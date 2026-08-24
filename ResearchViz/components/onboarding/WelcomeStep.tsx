import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Terminal, FileImage, ArrowRight } from "lucide-react";

interface WelcomeStepProps {
  onNext: () => void;
}

export default function WelcomeStep({ onNext }: WelcomeStepProps) {
  return (
    <div className="flex flex-col items-center text-center space-y-6 max-w-3xl mx-auto p-4">
      {/* Premium Logo (Moon and Zs outlines) */}
      <div className="relative flex items-center justify-center w-24 h-24 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-2xl shadow-md transform hover:rotate-6 transition-transform duration-300">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-12 h-12"
        >
          <g transform="translate(-1, 2) scale(0.9)">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </g>
          <path d="M19 3h3l-3 4h3" strokeWidth="2" />
          <path d="M15 7h2.5l-2.5 3h2.5" strokeWidth="1.6" />
          <path d="M11 11h2l-2 2.5h2" strokeWidth="1.2" />
        </svg>
        <Badge className="absolute -bottom-2 -right-4 bg-blue-600 hover:bg-blue-700 text-white border-none px-2 py-0.5 text-[10px]">
          v1.0.0
        </Badge>
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Welcome to Snooze
        </h1>
        <p className="text-muted-foreground text-lg max-w-md mx-auto">
          Publication-quality scientific figures, charts, and diagrams. Generated locally on your machine.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full mt-4 text-left">
        <Card className="border border-border bg-card shadow-sm">
          <CardContent className="flex items-start gap-4 p-4">
            <div className="p-2.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg shrink-0">
              <Sparkles size={24} />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">AI-Powered Clarification</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                Gemini asks smart questions about your paper context (column size, venue guidelines, DPI) to generate the ideal script.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-sm">
          <CardContent className="flex items-start gap-4 p-4">
            <div className="p-2.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg shrink-0">
              <Terminal size={24} />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Local Python Sandbox</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                Runs python scripts inside a secure sandbox to produce vector PDFs, SVGs, or high-DPI PNGs instantly.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-sm">
          <CardContent className="flex items-start gap-4 p-4">
            <div className="p-2.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg shrink-0">
              <FileImage size={24} />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Personal Archive & Gallery</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                Keep track of your generation history, bookmark favorites, and export with precise dimensions for Nature, IEEE, or ACM.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Button onClick={onNext} className="w-full py-6 mt-4 text-base bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition-colors shadow-sm">
        Get Started <ArrowRight className="ml-2 w-4 h-4" />
      </Button>
    </div>
  );
}
