"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useStore } from "@/lib/store";
import { useRouter } from 'next/navigation';
import { getPaperFigureSuggestions } from "@/lib/gemini";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Sparkles, 
  Send, 
  Trash2, 
  Bot, 
  User, 
  Loader2, 
  ArrowRight, 
  FileCode2, 
  AlertCircle, 
  BookOpen,
  MessageSquare
} from 'lucide-react';
import { toast } from 'sonner';

export default function PaperChatPage() {
  const router = useRouter();
  const store = useStore();
  
  const apiKey = store.apiKey;
  const selectedModel = store.selectedModel;
  const chatHistory = store.chatHistory || [];
  const addChatMessage = store.addChatMessage;
  const clearChatHistory = store.clearChatHistory;
  const setIsNavigating = store.setIsNavigating;

  const [inputVal, setInputVal] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Redirect if API key is missing
  useEffect(() => {
    if (store.isHydrated && !apiKey && selectedModel !== 'llama3.2') {
      toast.error('API key missing. Redirecting to onboarding...');
      router.push('/onboarding');
    }
  }, [apiKey, selectedModel, store.isHydrated, router]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [chatHistory, isAnalyzing]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim() || isAnalyzing) return;

    if (!apiKey && selectedModel !== 'llama3.2') {
      toast.error('API key not found. Please set it up in settings.');
      return;
    }

    const userMsg = inputVal.trim();
    setInputVal('');
    
    // 1. Add User message
    const userMessageId = `msg_user_${Date.now()}`;
    await addChatMessage({
      id: userMessageId,
      sender: 'user',
      text: userMsg,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });

    setIsAnalyzing(true);

    try {
      // 2. Call Gemini
      const result = await getPaperFigureSuggestions(apiKey || '', userMsg, selectedModel);
      
      // 3. Add Assistant message
      const assistantMessageId = `msg_assistant_${Date.now()}`;
      await addChatMessage({
        id: assistantMessageId,
        sender: 'assistant',
        text: `Based on your paper concept, here is an analysis of the visual representation needs along with suggested publication-quality figure ideas:`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        analysis: result.analysis,
        suggestions: result.suggestions
      });
      
      toast.success('Paper concept analyzed successfully!');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to analyze paper.');
      
      // Add error message to chat
      const errorMessageId = `msg_err_${Date.now()}`;
      await addChatMessage({
        id: errorMessageId,
        sender: 'assistant',
        text: `Sorry, I encountered an error while analyzing your paper: ${err.message || 'Unknown error'}. Please try again.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerate = (suggestion: { suggested_prompt: string; type: string; title: string }) => {
    store.setCurrentPrompt(suggestion.suggested_prompt);
    store.setFigureType(suggestion.type);
    store.setTriggerGenerationOnLoad(true);
    setIsNavigating(true);
    toast.success(`Redirecting to Dashboard to generate: "${suggestion.title}"`);
    router.push('/');
  };

  const handleClearChat = async () => {
    if (confirm('Are you sure you want to clear your conversation history?')) {
      await clearChatHistory();
      toast.success('Conversation history cleared.');
    }
  };

  const formatFigureType = (type: string) => {
    return type
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  if (!store.isHydrated) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-sm text-muted-foreground flex items-center gap-2">
          <Loader2 size={16} className="animate-spin text-blue-500" />
          Loading chat...
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background relative max-w-5xl mx-auto overflow-hidden">
      {/* Header bar */}
      <div className="flex items-center justify-between px-8 py-5 border-b border-border shrink-0 select-none">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600/10 text-blue-500 rounded-xl">
            <MessageSquare size={22} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">Paper Copilot</h1>
            <p className="text-xs text-muted-foreground font-medium">Analyze paper concepts and suggest figure layouts.</p>
          </div>
        </div>

        {chatHistory.length > 0 && (
          <Button
            variant="ghost"
            onClick={handleClearChat}
            className="text-xs text-muted-foreground hover:text-rose-600 cursor-pointer h-9 px-3 flex items-center gap-1.5 hover:bg-rose-500/10 rounded-lg transition-colors"
          >
            <Trash2 size={13} />
            Clear Chat
          </Button>
        )}
      </div>

      {/* Chat scroll section */}
      <ScrollArea ref={scrollAreaRef} className="flex-1 h-0 min-h-0 bg-background/50 px-8 py-6">
        <div className="space-y-6 max-w-3xl mx-auto pb-4">
          
          {/* Welcome Message */}
          {chatHistory.length === 0 && (
            <Card className="border border-border bg-card shadow-sm rounded-xl overflow-hidden animate-in fade-in duration-300">
              <CardContent className="p-6 md:p-8 flex items-start gap-4">
                <div className="p-3 bg-blue-500/15 text-blue-600 dark:text-blue-400 rounded-xl shrink-0">
                  <BookOpen size={24} />
                </div>
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-foreground">Plan your Paper Visualizations</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                    Hello! I am your scientific figure consultant. Paste your paper title, abstract, concept, or description below. 
                    I'll analyze the research structure and suggest exact figures, plots, and charts that would make your paper stand out, along with click-to-generate prompts.
                  </p>
                  <div className="pt-2 text-[10px] text-muted-foreground font-semibold uppercase tracking-wider block">
                    Supported plots: Line graphs, confusions, bar charts, architectures, heatmaps & custom
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Messages loop */}
          {chatHistory.map((msg) => (
            <div 
              key={msg.id}
              className={`flex gap-4 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in duration-200`}
            >
              {/* Avatar on Left (AI) */}
              {msg.sender === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-450 border border-blue-500/20 flex items-center justify-center shrink-0 shadow-xs">
                  <Bot size={16} />
                </div>
              )}

              {/* Message bubble */}
              <div className={`flex flex-col space-y-1.5 max-w-[85%] ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`rounded-xl p-4 text-xs leading-relaxed font-medium ${
                  msg.sender === 'user' 
                    ? 'bg-blue-600 text-white font-semibold' 
                    : 'bg-card border border-border text-foreground'
                }`}>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>

                {/* If AI message, render Analysis & suggestions cards */}
                {msg.sender === 'assistant' && (msg.analysis || msg.suggestions) && (
                  <div className="space-y-4 mt-2 w-full">
                    {msg.analysis && (
                      <div className="bg-muted/30 border border-border/50 rounded-xl p-4 text-xs text-muted-foreground font-medium leading-relaxed">
                        <span className="font-bold text-foreground block mb-1">Concept Analysis</span>
                        {msg.analysis}
                      </div>
                    )}

                    {msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="space-y-3">
                        <span className="font-bold text-xs text-foreground/80 block">Suggested Visualizations:</span>
                        <div className="grid grid-cols-1 gap-3">
                          {msg.suggestions.map((suggestion, idx) => (
                            <Card key={idx} className="border border-border bg-card shadow-xs rounded-xl overflow-hidden hover:border-border-hover transition-colors">
                              <CardHeader className="p-4 pb-2 border-b border-border/40 bg-muted/10">
                                <div className="flex items-center justify-between gap-3">
                                  <div className="space-y-0.5">
                                    <h4 className="text-xs font-bold text-foreground">{suggestion.title}</h4>
                                    <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider block">
                                      {formatFigureType(suggestion.type)}
                                    </span>
                                  </div>
                                </div>
                              </CardHeader>
                              <CardContent className="p-4 space-y-3">
                                <p className="text-[11px] text-muted-foreground leading-normal font-medium">{suggestion.description}</p>
                                
                                <div className="bg-muted/40 p-2.5 rounded-lg border border-border/60">
                                  <span className="text-[9px] font-bold text-muted-foreground uppercase block mb-1">Generated Prompt</span>
                                  <p className="text-[10px] font-mono text-foreground font-medium leading-relaxed select-all">
                                    {suggestion.suggested_prompt}
                                  </p>
                                </div>

                                <Button
                                  size="sm"
                                  onClick={() => handleGenerate(suggestion as any)}
                                  className="w-full bg-blue-600 hover:bg-blue-700 text-white cursor-pointer h-9 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                                >
                                  Generate Figure
                                  <ArrowRight size={13} />
                                </Button>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <span className="text-[9px] text-muted-foreground/60 font-mono px-1">
                  {msg.timestamp}
                </span>
              </div>

              {/* Avatar on Right (User) */}
              {msg.sender === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-[#1E293B] text-white border border-border flex items-center justify-center shrink-0 shadow-xs">
                  <User size={16} />
                </div>
              )}
            </div>
          ))}

          {/* Analyzing loader indicator */}
          {isAnalyzing && (
            <div className="flex gap-4 justify-start animate-in fade-in duration-200">
              <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-450 border border-blue-500/20 flex items-center justify-center shrink-0 shadow-xs">
                <Bot size={16} />
              </div>
              <div className="flex flex-col space-y-1.5 max-w-[85%]">
                <div className="rounded-xl p-4 bg-card border border-border text-foreground flex items-center gap-2.5">
                  <Loader2 size={14} className="animate-spin text-blue-600 shrink-0" />
                  <span className="text-xs font-medium text-muted-foreground">Analyzing research paper concept and compiling suggestions...</span>
                </div>
              </div>
            </div>
          )}

        </div>
      </ScrollArea>

      {/* Input panel */}
      <div className="px-8 py-5 border-t border-border shrink-0 select-none bg-background">
        <form onSubmit={handleSend} className="max-w-3xl mx-auto flex gap-3 items-end">
          <div className="flex-grow">
            <Textarea
              placeholder="Paste your paper abstract, concept description, or general ideas here..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              className="bg-card border-border text-foreground text-xs leading-relaxed min-h-[50px] max-h-[140px] resize-y"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              disabled={isAnalyzing}
            />
          </div>
          
          <Button
            type="submit"
            disabled={!inputVal.trim() || isAnalyzing}
            className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer h-12 w-12 rounded-xl flex items-center justify-center shadow-sm shrink-0 transition-all hover:scale-105 active:scale-95"
          >
            <Send size={16} />
          </Button>
        </form>
        <span className="text-[9px] text-muted-foreground/50 text-center block mt-2 font-medium">
          Powered by Gemini {selectedModel === 'gemini-2.5-flash' ? '2.5 Flash' : 'AI'} • Suggests publication-ready visualizations
        </span>
      </div>

    </div>
  );
}
