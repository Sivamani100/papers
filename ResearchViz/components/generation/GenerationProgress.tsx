"use client";

import React from 'react';
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Circle, Loader2, AlertCircle } from 'lucide-react';
import { Separator } from "@/components/ui/separator";

interface GenerationProgressProps {
  status: 'idle' | 'clarifying' | 'scripting' | 'executing' | 'done' | 'error';
  error: string | null;
}

interface StepItem {
  key: string;
  label: string;
}

export default function GenerationProgress({ status, error }: GenerationProgressProps) {
  const steps: StepItem[] = [
    { key: 'clarifying', label: 'Analyzing intent & preparing questions' },
    { key: 'answering', label: 'Waiting for paper specifications' },
    { key: 'scripting', label: 'Generating Python script via Gemini' },
    { key: 'executing', label: 'Executing in local Python sandbox' },
    { key: 'done', label: 'Rendering figure' }
  ];

  // Helper to determine the status of each step index
  const getStepStatus = (index: number) => {
    if (status === 'error') {
      // If error, mark all steps before the current active one as completed, and current active one as error
      const currentActiveIndex = getActiveIndex();
      if (index < currentActiveIndex) return 'completed';
      if (index === currentActiveIndex) return 'error';
      return 'pending';
    }

    const activeIndex = getActiveIndex();
    if (index < activeIndex) return 'completed';
    if (index === activeIndex) return 'active';
    return 'pending';
  };

  const getActiveIndex = () => {
    switch (status) {
      case 'clarifying':
        return 0; // we are generating questions
      case 'scripting':
        return 2; // generating script (answering answers is index 1, which completed when we get to scripting)
      case 'executing':
        return 3;
      case 'done':
        return 5; // all completed
      case 'idle':
      default:
        return -1;
    }
  };

  const getProgressValue = () => {
    if (status === 'error') return 0;
    const active = getActiveIndex();
    if (active === -1) return 0;
    if (status === 'done') return 100;
    // Map index out of 4 (5 states)
    return (active / (steps.length - 1)) * 100;
  };

  if (status === 'idle') return null;

  return (
    <div className="border border-border bg-card rounded-xl p-5 shadow-sm space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-foreground">Generation pipeline</span>
          <span className="text-xs text-muted-foreground font-medium font-mono">
            {status === 'done' ? '100% Completed' : status === 'error' ? 'Pipeline error' : 'Processing...'}
          </span>
        </div>
        <Progress value={getProgressValue()} className="h-2 bg-muted" />
      </div>

      <div className="space-y-4">
        {steps.map((step, idx) => {
          const stepState = getStepStatus(idx);
          
          return (
            <div key={step.key} className="flex items-start gap-3 text-left">
              <div className="pt-0.5 shrink-0">
                {stepState === 'completed' && (
                  <CheckCircle2 size={18} className="text-emerald-500 fill-emerald-500/10" />
                )}
                {stepState === 'active' && (
                  <Loader2 size={18} className="text-blue-600 dark:text-blue-450 animate-spin" />
                )}
                {stepState === 'pending' && (
                  <Circle size={18} className="text-muted-foreground/40" />
                )}
                {stepState === 'error' && (
                  <AlertCircle size={18} className="text-red-500 fill-red-500/10" />
                )}
              </div>
              <div className="space-y-0.5">
                <span className={`text-sm font-medium ${
                  stepState === 'active' 
                    ? 'text-blue-600 dark:text-blue-400 font-semibold animate-pulse' 
                    : stepState === 'completed'
                    ? 'text-foreground/80'
                    : stepState === 'error'
                    ? 'text-red-650 dark:text-red-400 font-semibold'
                    : 'text-muted-foreground'
                }`}>
                  {step.label}
                </span>
                
                {stepState === 'error' && error && (
                  <p className="text-xs font-mono text-red-500 mt-1 bg-red-500/10 p-2 border border-red-500/20 rounded leading-normal">
                    {error}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
