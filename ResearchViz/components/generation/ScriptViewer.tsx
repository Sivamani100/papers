"use client";

import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Copy, Check, FileCode2 } from 'lucide-react';
import { toast } from 'sonner';

interface ScriptViewerProps {
  script: string | null;
  explanation?: string | null;
}

export default function ScriptViewer({ script, explanation }: ScriptViewerProps) {
  const [copied, setCopied] = useState(false);

  if (!script) {
    return (
      <div className="flex flex-col items-center justify-center h-[200px] text-center border border-border rounded-lg bg-card p-4">
        <FileCode2 size={24} className="text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground font-medium">No Python script generated yet.</p>
      </div>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(script);
    setCopied(true);
    toast.success('Python script copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  // Split lines to render with line numbers
  const lines = script.split('\n');

  return (
    <div className="space-y-3">
      {explanation && (
        <p className="text-xs text-foreground leading-relaxed bg-muted/40 border border-border p-3 rounded-lg font-medium">
          {explanation}
        </p>
      )}

      <div className="relative border border-border bg-[#1A1D23] rounded-lg overflow-hidden flex flex-col h-[400px]">
        {/* Header Bar */}
        <div className="h-10 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between shrink-0 select-none">
          <span className="text-[11px] font-mono text-slate-400">figure_generator.py</span>
          <Button
            size="icon"
            variant="ghost"
            onClick={handleCopy}
            className="w-7 h-7 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md cursor-pointer"
          >
            {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
          </Button>
        </div>

        {/* Code Block scroll area */}
        <ScrollArea className="flex-1 font-mono text-xs text-slate-300 leading-normal p-4 bg-[#1E222A]">
          <pre className="flex">
            {/* Line Numbers */}
            <div className="text-slate-600 select-none pr-4 text-right border-r border-slate-800/60 font-mono w-8 shrink-0">
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            {/* Code Content */}
            <code className="pl-4 font-mono text-slate-100 block whitespace-pre">
              {script}
            </code>
          </pre>
        </ScrollArea>
      </div>
    </div>
  );
}
