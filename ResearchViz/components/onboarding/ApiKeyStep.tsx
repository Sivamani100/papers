import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  HelpCircle, Key, KeyRound, Loader2, CheckCircle2, 
  AlertCircle, ArrowRight, ArrowLeft, Cloud, Cpu, Download, RefreshCw 
} from "lucide-react";
import { askGemini } from "@/lib/gemini";
import { useStore } from "@/lib/store";

interface ApiKeyStepProps {
  onNext: () => void;
  onBack: () => void;
}

export default function ApiKeyStep({ onNext, onBack }: ApiKeyStepProps) {
  const selectedModel = useStore((state) => state.selectedModel);
  const setSelectedModel = useStore((state) => state.setSelectedModel);
  const setStoreApiKey = useStore((state) => state.setApiKey);

  // Mode: 'select' | 'gemini' | 'llama'
  const [mode, setMode] = useState<'select' | 'gemini' | 'llama'>('select');

  // Gemini States
  const [keyInput, setKeyInput] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [validationStatus, setValidationStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  // Llama Local States
  const [ollamaStatus, setOllamaStatus] = useState<'idle' | 'checking' | 'not_running' | 'model_missing' | 'downloading' | 'ready' | 'error'>('idle');
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadStatusText, setDownloadStatusText] = useState('');
  const [llamaError, setLlamaError] = useState('');

  // Auto-check Ollama if local mode is entered
  useEffect(() => {
    if (mode === 'llama') {
      checkOllama();
    }
  }, [mode]);

  const checkOllama = async () => {
    setOllamaStatus('checking');
    setLlamaError('');
    try {
      const res = await fetch('http://localhost:11434/api/tags');
      if (!res.ok) {
        throw new Error(`Ollama responded with status: ${res.status}`);
      }
      const data = await res.json();
      const models = data.models || [];
      // Check if llama3.2 (3B) is in the local tags list
      const hasLlama = models.some((m: any) => m.name.startsWith('llama3.2'));
      
      if (hasLlama) {
        setOllamaStatus('ready');
        await setSelectedModel('llama3.2');
        await setStoreApiKey('local_model_active'); // set dummy key to pass store hydration check
      } else {
        setOllamaStatus('model_missing');
      }
    } catch (err: any) {
      console.warn('Ollama not running:', err);
      setOllamaStatus('not_running');
    }
  };

  const handleDownloadLlama = async () => {
    setOllamaStatus('downloading');
    setDownloadProgress(0);
    setDownloadStatusText('Connecting to Ollama library...');
    setLlamaError('');

    try {
      const response = await fetch('http://localhost:11434/api/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'llama3.2', stream: true }),
      });

      if (!response.ok) {
        throw new Error(`Pull API responded with status: ${response.status}`);
      }

      if (!response.body) {
        throw new Error('Readable stream not supported on response.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value, { stream: !done });
          // Ollama outputs separate JSON chunks split by newlines
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (line.trim()) {
              try {
                const parsed = JSON.parse(line);
                if (parsed.status === 'downloading' && parsed.total) {
                  const pct = Math.round((parsed.completed / parsed.total) * 100);
                  setDownloadProgress(pct);
                  const mbs = (parsed.completed / (1024 * 1024)).toFixed(0);
                  const totalMbs = (parsed.total / (1024 * 1024)).toFixed(0);
                  setDownloadStatusText(`Downloading: ${pct}% (${mbs} MB / ${totalMbs} MB)`);
                } else if (parsed.status) {
                  // e.g. "verifying sha256...", "success"
                  setDownloadStatusText(parsed.status.charAt(0).toUpperCase() + parsed.status.slice(1));
                  if (parsed.status === 'success') {
                    setDownloadProgress(100);
                  }
                }
              } catch (e) {
                // Ignore partial JSON parsing errors
              }
            }
          }
        }
      }

      setOllamaStatus('ready');
      await setSelectedModel('llama3.2');
      await setStoreApiKey('local_model_active');
    } catch (err: any) {
      console.error(err);
      setOllamaStatus('error');
      setLlamaError(err.message || 'Failed to download local model.');
    }
  };

  const handleValidateGemini = async () => {
    if (!keyInput.trim()) {
      setValidationStatus('error');
      setErrorMsg('API Key cannot be empty.');
      return;
    }

    setIsValidating(true);
    setValidationStatus('idle');
    setErrorMsg('');

    try {
      // Run a quick test connection using Gemini 2.5 Flash
      const testResult = await askGemini(
        keyInput.trim(),
        "You are a test connection assistant. Output only 'OK' if you receive this message.",
        "Test connection",
        "gemini-2.5-flash"
      );

      if (testResult.includes('OK') || testResult.trim().length > 0) {
        setValidationStatus('success');
        await setStoreApiKey(keyInput.trim());
        await setSelectedModel('gemini-2.5-flash');
      } else {
        throw new Error('Unexpected response from API');
      }
    } catch (err: any) {
      console.error(err);
      setValidationStatus('error');
      setErrorMsg(
        err.message || 
        'Could not connect to Gemini. Please check your network connection and ensure your API key is valid.'
      );
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="space-y-6">
      {mode === 'select' && (
        <Card className="w-full max-w-3xl mx-auto border border-border bg-card shadow-md animate-in fade-in duration-200">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-foreground text-center">Choose Your AI Engine</CardTitle>
            <CardDescription className="text-center text-muted-foreground">
              Select whether you want to run Snooze using the Cloud (Google Gemini) or entirely offline (Llama 3.2 Local).
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
            
            {/* Cloud Gemini Option */}
            <div 
              onClick={() => setMode('gemini')}
              className="group border border-border hover:border-blue-500/50 bg-muted/10 hover:bg-blue-500/5 dark:hover:bg-blue-500/5 p-6 rounded-xl cursor-pointer flex flex-col items-center text-center space-y-4 transition-all duration-200 hover:scale-[1.01] hover:shadow-md"
            >
              <div className="p-4 bg-blue-600/10 text-blue-600 dark:text-blue-450 rounded-2xl group-hover:scale-110 transition-transform">
                <Cloud size={32} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-foreground group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">Cloud Mode (Gemini)</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Extremely fast, zero system overhead, and highly accurate. Requires a free Google Gemini API Key.
                </p>
              </div>
              <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 border-none text-[10px] font-bold">Recommended</Badge>
            </div>

            {/* Local Llama Option */}
            <div 
              onClick={() => setMode('llama')}
              className="group border border-border hover:border-indigo-500/50 bg-muted/10 hover:bg-indigo-500/5 dark:hover:bg-indigo-500/5 p-6 rounded-xl cursor-pointer flex flex-col items-center text-center space-y-4 transition-all duration-200 hover:scale-[1.01] hover:shadow-md"
            >
              <div className="p-4 bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 rounded-2xl group-hover:scale-110 transition-transform">
                <Cpu size={32} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Local Mode (Llama 3.2)</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  100% offline and private. Runs Llama 3.2 (3B) locally on your system using Ollama. No API key required.
                </p>
              </div>
              <Badge variant="secondary" className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 border-none text-[10px] font-bold">Offline & Private</Badge>
            </div>

          </CardContent>
          <CardFooter className="flex items-center justify-between border-t border-border pt-4 bg-muted/20 rounded-b-lg">
            <Button
              variant="outline"
              onClick={onBack}
              className="border-border text-foreground hover:bg-muted cursor-pointer"
            >
              <ArrowLeft className="mr-2 w-4 h-4" /> Back
            </Button>
          </CardFooter>
        </Card>
      )}

      {mode === 'gemini' && (
        <Card className="w-full max-w-3xl mx-auto border border-border bg-card shadow-md animate-in slide-in-from-right duration-250">
          <CardHeader className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-450 rounded-md">
                <KeyRound size={24} />
              </div>
              <div>
                <CardTitle className="text-xl font-bold text-foreground">Configure Gemini API</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Snooze requires a Gemini API Key to communicate with Google AI services.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="api-key" className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  Gemini API Key
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-muted-foreground hover:text-foreground cursor-help">
                        <HelpCircle size={16} />
                      </span>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      Your API Key will be stored locally in an encrypted file on your machine and is never sent to any external server other than the official Google API.
                    </TooltipContent>
                  </Tooltip>
                </Label>
                <a
                  href="https://aistudio.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline hover:text-blue-700 dark:hover:text-blue-300"
                >
                  Get a key from Google AI Studio
                </a>
              </div>

              <div className="relative">
                <Input
                  id="api-key"
                  type="password"
                  placeholder="AIzaSy..."
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  className="pr-10 font-mono text-sm border-border focus:border-blue-500 focus:ring-blue-500 bg-background text-foreground"
                  disabled={isValidating || validationStatus === 'success'}
                />
                <Key className="absolute right-3 top-3 text-muted-foreground w-4 h-4" />
              </div>
            </div>

            {isValidating && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                Validating API connection...
              </div>
            )}

            {validationStatus === 'success' && (
              <Alert className="bg-emerald-500/10 border-emerald-550/30 text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <AlertTitle className="font-semibold text-emerald-900 dark:text-emerald-200">Connection Successful!</AlertTitle>
                <AlertDescription className="text-sm text-emerald-700 dark:text-emerald-400/90">
                  Successfully validated and saved Gemini model <strong>gemini-2.5-flash</strong>. Click next to continue.
                </AlertDescription>
              </Alert>
            )}

            {validationStatus === 'error' && (
              <Alert variant="destructive" className="bg-rose-500/10 border-rose-550/30 text-rose-800 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-455" />
                <AlertTitle className="font-semibold text-rose-900 dark:text-rose-200">Validation Failed</AlertTitle>
                <AlertDescription className="text-sm text-rose-700 dark:text-rose-400/90">
                  {errorMsg}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>

          <CardFooter className="flex items-center justify-between border-t border-border pt-4 bg-muted/20 rounded-b-lg">
            <Button
              variant="outline"
              onClick={() => setMode('select')}
              disabled={isValidating}
              className="border-border text-foreground hover:bg-muted cursor-pointer"
            >
              <ArrowLeft className="mr-2 w-4 h-4" /> Back to Choice
            </Button>

            {validationStatus !== 'success' ? (
              <Button
                onClick={handleValidateGemini}
                disabled={isValidating || !keyInput}
                className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm"
              >
                {isValidating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Validating...
                  </>
                ) : (
                  'Validate Key'
                )}
              </Button>
            ) : (
              <Button
                onClick={onNext}
                className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm"
              >
                Continue <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            )}
          </CardFooter>
        </Card>
      )}

      {mode === 'llama' && (
        <Card className="w-full max-w-3xl mx-auto border border-border bg-card shadow-md animate-in slide-in-from-right duration-250">
          <CardHeader className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-md">
                <Cpu size={24} />
              </div>
              <div>
                <CardTitle className="text-xl font-bold text-foreground">Configure Llama 3.2 Local Model</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Run Snooze offline and privately on your machine using Ollama.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            
            {/* Ollama Status Checking */}
            {ollamaStatus === 'checking' && (
              <div className="flex flex-col items-center py-6 text-center space-y-3">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                <p className="text-sm font-semibold text-foreground">Detecting local Ollama installation...</p>
              </div>
            )}

            {/* Ollama Not Running/Installed */}
            {ollamaStatus === 'not_running' && (
              <div className="space-y-4">
                <Alert variant="destructive" className="bg-rose-500/10 border-rose-550/30 text-rose-800 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-455" />
                  <AlertTitle className="font-semibold text-rose-900 dark:text-rose-200">Ollama Not Detected</AlertTitle>
                  <AlertDescription className="text-xs leading-relaxed text-rose-700 dark:text-rose-400/90 space-y-2">
                    <p>Ollama is either not installed or is not currently running on your system.</p>
                    <p>Please follow these steps:</p>
                    <ol className="list-decimal pl-4 space-y-1 mt-1 font-semibold">
                      <li>Download and install Ollama from <a href="https://ollama.com" target="_blank" rel="noreferrer" className="text-blue-500 hover:underline">https://ollama.com</a>.</li>
                      <li>Launch the Ollama application on your computer.</li>
                      <li>Once running, click the <strong>Check Connection</strong> button below.</li>
                    </ol>
                  </AlertDescription>
                </Alert>
                <div className="flex justify-center">
                  <Button onClick={checkOllama} className="bg-indigo-600 hover:bg-indigo-750 text-white cursor-pointer gap-2">
                    <RefreshCw size={14} /> Check Connection
                  </Button>
                </div>
              </div>
            )}

            {/* Llama Model Missing */}
            {ollamaStatus === 'model_missing' && (
              <div className="space-y-4">
                <Alert className="bg-amber-500/10 border-amber-550/30 text-amber-800 dark:text-amber-300">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <AlertTitle className="font-semibold text-amber-900 dark:text-amber-200">Ollama Running - Model Missing</AlertTitle>
                  <AlertDescription className="text-xs text-amber-700 dark:text-amber-400/90">
                    Ollama was detected successfully, but the <strong>Llama 3.2 (3B)</strong> model is not installed.
                    We need to download it (~2.0 GB) onto your system to compile papers offline.
                  </AlertDescription>
                </Alert>
                <div className="flex flex-col items-center justify-center p-6 border border-border border-dashed rounded-xl space-y-4">
                  <div className="text-center space-y-1">
                    <h4 className="text-sm font-bold text-foreground">Download Llama 3.2 (3B)</h4>
                    <p className="text-xs text-muted-foreground">Approximate Size: 2.0 GB. This will be saved in your local Ollama storage.</p>
                  </div>
                  <Button onClick={handleDownloadLlama} className="bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer gap-2">
                    <Download size={14} /> Download Model
                  </Button>
                </div>
              </div>
            )}

            {/* Model Downloading Stream Progress */}
            {ollamaStatus === 'downloading' && (
              <div className="space-y-4 p-4 border border-border rounded-xl">
                <div className="flex items-center justify-between text-xs text-foreground font-bold">
                  <span>Downloading Llama 3.2 Model...</span>
                  <span>{downloadProgress}%</span>
                </div>
                <div className="w-full bg-muted h-3 rounded-full overflow-hidden border border-border">
                  <div 
                    className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${downloadProgress}%` }}
                  />
                </div>
                <div className="text-[10px] font-mono text-muted-foreground text-center">
                  {downloadStatusText || 'Preparing model files...'}
                </div>
              </div>
            )}

            {/* Local Model Ready */}
            {ollamaStatus === 'ready' && (
              <Alert className="bg-emerald-500/10 border-emerald-550/30 text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <AlertTitle className="font-semibold text-emerald-900 dark:text-emerald-200">Local Llama 3.2 Ready!</AlertTitle>
                <AlertDescription className="text-sm text-emerald-700 dark:text-emerald-400/90">
                  Ollama is connected and <strong>Llama 3.2</strong> is fully downloaded and ready for offline manuscript generation. Click continue below.
                </AlertDescription>
              </Alert>
            )}

            {/* Download/Setup Error */}
            {ollamaStatus === 'error' && (
              <div className="space-y-4">
                <Alert variant="destructive" className="bg-rose-500/10 border-rose-550/30 text-rose-800 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-455" />
                  <AlertTitle className="font-semibold text-rose-900 dark:text-rose-200">Model Download Failed</AlertTitle>
                  <AlertDescription className="text-sm text-rose-700 dark:text-rose-400/90">
                    {llamaError}
                  </AlertDescription>
                </Alert>
                <div className="flex justify-center">
                  <Button onClick={handleDownloadLlama} className="bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer gap-2">
                    <RefreshCw size={14} /> Retry Download
                  </Button>
                </div>
              </div>
            )}

          </CardContent>

          <CardFooter className="flex items-center justify-between border-t border-border pt-4 bg-muted/20 rounded-b-lg">
            <Button
              variant="outline"
              onClick={() => setMode('select')}
              disabled={ollamaStatus === 'downloading' || ollamaStatus === 'checking'}
              className="border-border text-foreground hover:bg-muted cursor-pointer"
            >
              <ArrowLeft className="mr-2 w-4 h-4" /> Back to Choice
            </Button>

            <Button
              onClick={onNext}
              disabled={ollamaStatus !== 'ready'}
              className="bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              Continue <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
