"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from "@/lib/store";
import { getClarifyingQuestions, generatePythonScript, refinePythonScript } from "@/lib/gemini";
import { getSpecsForVenue } from "@/lib/prompts/publication-db";
import { electronBridge } from "@/lib/electron-bridge";
import PromptInput from "@/components/generation/PromptInput";
import GenerationProgress from "@/components/generation/GenerationProgress";
import ClarificationDialog from "@/components/generation/ClarificationDialog";
import ImageResult from "@/components/generation/ImageResult";
import ScriptViewer from "@/components/generation/ScriptViewer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ResizableHandle, 
  ResizablePanel, 
  ResizablePanelGroup as ResizablePanelGroupOriginal
} from "@/components/ui/resizable";

const ResizablePanelGroup = ResizablePanelGroupOriginal as any;
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Terminal, FileImage, ShieldAlert, Cpu } from 'lucide-react';
import { toast } from 'sonner';
import { GeminiClarificationResponse } from '@/types';

export default function GenerationPage() {
  const router = useRouter();
  
  // Zustand Store values
  const apiKey = useStore((state) => state.apiKey);
  const selectedModel = useStore((state) => state.selectedModel);
  const defaultTheme = useStore((state) => state.defaultTheme);
  const generationStatus = useStore((state) => state.generationStatus);
  const generationError = useStore((state) => state.generationError);
  const executionLogs = useStore((state) => state.executionLogs);
  const currentPrompt = useStore((state) => state.currentPrompt);
  const currentImage = useStore((state) => state.currentImage);
  const currentImagePath = useStore((state) => state.currentImagePath);
  const generatedScript = useStore((state) => state.generatedScript);
  const generatedExplanation = useStore((state) => state.generatedExplanation);
  const pythonVersion = useStore((state) => state.pythonVersion);
  const triggerGenerationOnLoad = useStore((state) => state.triggerGenerationOnLoad);
  const setTriggerGenerationOnLoad = useStore((state) => state.setTriggerGenerationOnLoad);
  const isHydrated = useStore((state) => state.isHydrated);

  // Store setters
  const setStorePrompt = useStore((state) => state.setCurrentPrompt);
  const setStoreFigureType = useStore((state) => state.setFigureType);
  const setStoreClarificationAnswers = useStore((state) => state.setClarificationAnswers);
  const setStoreGeneratedScript = useStore((state) => state.setGeneratedScript);
  const setStoreGenerationStatus = useStore((state) => state.setGenerationStatus);
  const runPythonScript = useStore((state) => state.runPythonScript);
  const addLog = useStore((state) => state.addLog);

  // Page States
  const [showClarification, setShowClarification] = useState(false);
  const [clarificationData, setClarificationData] = useState<GeminiClarificationResponse | null>(null);
  const [activeTab, setActiveTab] = useState('preview');

  // Verify onboarding / API key exists & handle auto-generation trigger
  useEffect(() => {
    if (isHydrated) {
      if (!apiKey && selectedModel !== 'llama3.2') {
        toast.error('API key missing. Redirecting to onboarding...');
        router.push('/onboarding');
      } else if (triggerGenerationOnLoad) {
        setTriggerGenerationOnLoad(false);
        const storedPrompt = useStore.getState().currentPrompt;
        const storedType = useStore.getState().figureType;
        if (storedPrompt) {
          addLog('system', `Auto-triggering generation for: "${storedPrompt}"`);
          handleStartClarification(storedPrompt, storedType);
        }
      }
    }
  }, [isHydrated, apiKey, selectedModel, router, triggerGenerationOnLoad]);

  // Step 1: Start the flow by analyzing prompt for clarification questions
  const handleStartClarification = async (prompt: string, figureType: string | null) => {
    if (!apiKey && selectedModel !== 'llama3.2') {
      toast.error('API key not found. Please add your key in Settings.');
      return;
    }

    setStorePrompt(prompt);
    setStoreFigureType(figureType);

    // If Preferences profile is active, skip clarification
    const storeState = useStore.getState();
    if (storeState.usePreferencesProfile) {
      addLog('system', 'Preferences Profile is active. Bypassing clarification questions...');
      const answers: Record<string, any> = {
        publication_venue: storeState.prefPublicationVenue,
        column_format: storeState.prefColumnFormat,
        color_mode: storeState.prefColorMode,
        dpi: storeState.prefDpi,
        data_source: storeState.prefDataSource,
        style_preference: storeState.prefStylePreference,
        additional_notes: storeState.prefAdditionalNotes
      };
      await handleClarificationSubmit(answers, prompt);
      return;
    }

    setStoreGenerationStatus('clarifying');
    addLog('system', `Analyzing prompt with Gemini model (${selectedModel})...`);

    try {
      const data = await getClarifyingQuestions(apiKey || '', prompt, selectedModel);
      setClarificationData(data);
      setShowClarification(true);
      addLog('system', 'Clarification questions received. Awaiting user response.');
    } catch (err: any) {
      console.error(err);
      setStoreGenerationStatus('error', err.message || 'Failed to analyze prompt.');
      toast.error('Error analyzing prompt. Check logs.');
    }
  };

  // Step 2: User answered questions, now compile script and run sandbox
  const handleClarificationSubmit = async (answers: Record<string, any>, promptOverride?: string) => {
    setShowClarification(false);
    setStoreClarificationAnswers(answers);
    
    if (!apiKey && selectedModel !== 'llama3.2') return;

    setStoreGenerationStatus('scripting');
    addLog('system', 'Generating visualization script via Gemini...');

    try {
      // Calculate figure dimensions from standards DB
      const isDoubleCol = 
        answers.column_format?.includes('Double column') || 
        answers.column_format?.includes('spanning');
      const specs = getSpecsForVenue(answers.publication_venue, isDoubleCol);

      // Determine if user explicitly asked for dark mode/background in prompt or answers
      const activePrompt = promptOverride || useStore.getState().currentPrompt;
      const promptLower = activePrompt.toLowerCase();
      const answersStr = JSON.stringify(answers).toLowerCase();
      const hasDarkRequest = 
        promptLower.includes('dark') || 
        promptLower.includes('black background') || 
        promptLower.includes('dark theme') || 
        promptLower.includes('dark mode') || 
        promptLower.includes('night mode') ||
        promptLower.includes('inverted color') ||
        promptLower.includes('dark background') ||
        answersStr.includes('dark') ||
        answersStr.includes('black background') ||
        answersStr.includes('dark theme') ||
        answersStr.includes('dark mode') ||
        answersStr.includes('night mode') ||
        answersStr.includes('inverted color') ||
        answersStr.includes('dark background');
      
      const targetTheme = hasDarkRequest 
        ? 'academic-dark' 
        : (defaultTheme === 'academic-dark' ? 'academic' : defaultTheme);

      // Call Gemini script generation
      const genResult = await generatePythonScript(
        apiKey || '',
        activePrompt,
        answers,
        specs,
        selectedModel,
        targetTheme
      );
      setStoreGeneratedScript(genResult.script, genResult.explanation, genResult.libraries_required);
      addLog('system', `Script generated successfully: ${genResult.explanation}`);
      
      // Auto-install dependencies if needed
      if (genResult.libraries_required && genResult.libraries_required.length > 0) {
        addLog('system', `Checking dependencies: ${genResult.libraries_required.join(', ')}`);
        setStoreGenerationStatus('executing');
        addLog('system', `Running: pip install ${genResult.libraries_required.join(' ')} --quiet`);
        await electronBridge.python.installDeps(genResult.libraries_required);
      }

      // Execute Script
      addLog('system', `Spawning Python interpreter to render ${genResult.output_filename}...`);
      setActiveTab('logs'); // Switch tab to show logs during execution
      
      const execution = await runPythonScript(genResult.output_filename);
      if (execution.success) {
        toast.success('Figure generated successfully!');
        setActiveTab('preview'); // Switch back to preview
      } else {
        toast.error('Python execution failed. Check logs.');
      }
    } catch (err: any) {
      console.error(err);
      setStoreGenerationStatus('error', err.message || 'Failed to compile script.');
      toast.error('Error compiling script. Check logs.');
    }
  };

  const handleRefineSubmit = async (refinementRequest: string) => {
    if (!apiKey && selectedModel !== 'llama3.2') {
      toast.error('API key not found. Please add your key in Settings.');
      return;
    }
    if (!generatedScript) {
      toast.error('No script found to modify. Please generate a figure first.');
      return;
    }

    setStoreGenerationStatus('scripting');
    addLog('system', `Submitting design adjustments to Gemini: "${refinementRequest}"`);

    try {
      const genResult = await refinePythonScript(
        apiKey || '',
        generatedScript,
        refinementRequest,
        selectedModel
      );
      setStoreGeneratedScript(genResult.script, genResult.explanation, genResult.libraries_required);
      addLog('system', `Script refined successfully: ${genResult.explanation}`);

      // Auto-install dependencies if needed
      if (genResult.libraries_required && genResult.libraries_required.length > 0) {
        addLog('system', `Checking new dependencies: ${genResult.libraries_required.join(', ')}`);
        setStoreGenerationStatus('executing');
        addLog('system', `Running: pip install ${genResult.libraries_required.join(' ')} --quiet`);
        await electronBridge.python.installDeps(genResult.libraries_required);
      }

      // Execute Script
      addLog('system', 'Spawning Python interpreter to run updated script...');
      setActiveTab('logs');

      const filename = currentImagePath ? currentImagePath.split(/[\\/]/).pop() || 'figure.png' : 'figure.png';
      const execution = await runPythonScript(filename);
      if (execution.success) {
        toast.success('Figure modified successfully!');
        setActiveTab('preview');
      } else {
        toast.error('Python execution failed. Check logs.');
      }
    } catch (err: any) {
      console.error(err);
      setStoreGenerationStatus('error', err.message || 'Failed to modify figure.');
      toast.error('Error modifying figure. Check logs.');
    }
  };

  const handleRefine = () => {
    const el = document.getElementById('prompt-textarea');
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      toast.info('Adjust your prompt in the editor panel and generate again.');
    }
  };

  const handleRegenerate = async () => {
    if (!generatedScript) return;
    addLog('system', 'Re-executing Python sandbox script...');
    setStoreGenerationStatus('executing');
    setActiveTab('logs');
    
    const filename = currentImagePath ? currentImagePath.split(/[\\/]/).pop() || 'figure.png' : 'figure.png';
    const execution = await runPythonScript(filename);
    if (execution.success) {
      toast.success('Figure regenerated successfully!');
      setActiveTab('preview');
    } else {
      toast.error('Re-execution failed. Check logs.');
    }
  };

  const isWorking = ['clarifying', 'scripting', 'executing'].includes(generationStatus);

  return (
    <div className="h-full flex flex-col overflow-hidden bg-background">
      {/* Resizable Left (Editor) / Right (Result) Split */}
      <ResizablePanelGroup direction="horizontal" className="flex-1 items-stretch">
        
        {/* Left Input & Configuration Panel (100% width if no output ready) */}
        <ResizablePanel defaultSize={currentImage ? 60 : 100} minSize={45}>
          <ScrollArea className="h-full">
            <div className="p-8 space-y-6 max-w-5xl mx-auto">
              
              {/* Python Check Warning Bar */}
              {!pythonVersion && (
                <div className="border border-amber-500/20 bg-amber-500/10 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-700 dark:text-amber-450 shadow-xs">
                  <ShieldAlert className="shrink-0 w-5 h-5 text-amber-600 dark:text-amber-500" />
                  <div className="space-y-1">
                    <p className="font-bold text-amber-900 dark:text-amber-200 text-[13px]">Local Python Environment Missing</p>
                    <p className="text-amber-800/80 dark:text-amber-300/80 leading-relaxed text-xs">
                      We couldn't detect a local Python installation. Script generation remains active, but local code execution is disabled. You can resolve this in Settings.
                    </p>
                  </div>
                </div>
              )}

              {/* Title Section */}
              <div className="flex items-start justify-between border-b border-border pb-5">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-bold uppercase tracking-wider select-none">
                    <Sparkles size={11} className="fill-current text-blue-500" />
                    AI-Powered Sandbox
                  </div>
                  <h2 className="text-2xl font-black text-foreground tracking-tight">
                    Scientific Figure Designer
                  </h2>
                  <p className="text-[13px] text-muted-foreground font-medium">
                    Specify data details, visual preferences, and target journal specs to compile and render publication-grade plots.
                  </p>
                </div>
              </div>

              {/* Input Form */}
              <PromptInput 
                onGenerate={handleStartClarification} 
                onRefine={handleRefineSubmit}
                disabled={isWorking} 
                mode={currentImage ? 'refine' : 'create'}
              />

              {/* Generation Progress Indicator */}
              <GenerationProgress 
                status={generationStatus} 
                error={generationError} 
              />
            </div>
          </ScrollArea>
        </ResizablePanel>

        {currentImage && (
          <>
            <ResizableHandle className="bg-border w-[1px]" />

            {/* Right Output & Preview Panel (40%) */}
            <ResizablePanel defaultSize={40} minSize={30}>
              <div className="h-full bg-card flex flex-col">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
                  {/* Tabs selection bar */}
                  <div className="px-4 border-b border-border bg-muted/20 h-12 flex items-center justify-between shrink-0 select-none">
                    <TabsList className="bg-muted rounded-lg p-0.5 border border-border">
                      <TabsTrigger value="preview" className="text-xs px-3 py-1 cursor-pointer">Preview</TabsTrigger>
                      <TabsTrigger value="script" className="text-xs px-3 py-1 cursor-pointer">Script</TabsTrigger>
                      <TabsTrigger value="logs" className="text-xs px-3 py-1 cursor-pointer">Logs</TabsTrigger>
                    </TabsList>
                    
                    {generationStatus === 'executing' && (
                      <span className="flex items-center gap-1 text-[10px] text-blue-600 font-semibold font-mono animate-pulse">
                        <Cpu size={12} className="animate-spin" /> RUNNING SANDBOX
                      </span>
                    )}
                  </div>

                  {/* Tab contents */}
                  <div className="flex-1 overflow-hidden">
                    <TabsContent value="preview" className="m-0 h-full p-4 overflow-auto">
                      <ImageResult 
                        onRefine={handleRefine} 
                        onRegenerate={handleRegenerate} 
                      />
                    </TabsContent>

                    <TabsContent value="script" className="m-0 h-full p-4 overflow-auto">
                      <ScriptViewer 
                        script={generatedScript} 
                        explanation={generatedExplanation} 
                      />
                    </TabsContent>

                    <TabsContent value="logs" className="m-0 h-full p-4 overflow-hidden flex flex-col">
                      <div className="flex-1 border border-border bg-[#1A1D23] rounded-lg overflow-hidden flex flex-col font-mono text-xs text-slate-300">
                        {/* Terminal header */}
                        <div className="h-8 bg-slate-900 border-b border-slate-800 px-3 flex items-center gap-2 select-none">
                          <Terminal size={14} className="text-slate-400" />
                          <span className="text-[10px] font-mono text-slate-400">Sandbox console outputs</span>
                        </div>
                        
                        {/* Terminal log items */}
                        <ScrollArea className="flex-1 p-3 bg-[#1E222A]">
                          {executionLogs.length === 0 ? (
                            <div className="text-slate-500 font-mono text-xs italic py-2">Waiting for logs...</div>
                          ) : (
                            <div className="space-y-1.5 font-mono">
                              {executionLogs.map((log, idx) => (
                                <div key={idx} className="flex gap-2 font-mono leading-relaxed">
                                  <span className="text-slate-500 shrink-0 select-none font-mono">[{log.timestamp}]</span>
                                  <span className={`font-mono ${
                                    log.type === 'stderr' 
                                      ? 'text-red-400' 
                                      : log.type === 'system'
                                      ? 'text-blue-400 font-semibold'
                                      : 'text-slate-300'
                                  }`}>
                                    {log.message}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </ScrollArea>
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
              </div>
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>

      {/* Interactive Clarification Dialog */}
      <ClarificationDialog
        open={showClarification}
        onOpenChange={setShowClarification}
        data={clarificationData}
        onSubmit={handleClarificationSubmit}
      />
    </div>
  );
}
