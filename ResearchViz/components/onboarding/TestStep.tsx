import React, { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useStore } from "@/lib/store";
import { Loader2, CheckCircle2, AlertTriangle, ArrowLeft, ArrowRight, ShieldCheck, Terminal, Cpu } from "lucide-react";

interface TestStepProps {
  onFinish: () => void;
  onBack: () => void;
}

export default function TestStep({ onFinish, onBack }: TestStepProps) {
  const checkPython = useStore((state) => state.checkPython);
  const pythonCommand = useStore((state) => state.pythonCommand);
  const pythonVersion = useStore((state) => state.pythonVersion);
  const isPythonChecking = useStore((state) => state.isPythonChecking);
  
  const [checking, setChecking] = useState(false);
  const [checkedOnce, setCheckedOnce] = useState(false);

  const performCheck = async () => {
    setChecking(true);
    await checkPython();
    setChecking(false);
    setCheckedOnce(true);
  };

  useEffect(() => {
    performCheck();
  }, []);

  const hasPython = !!pythonVersion;

  return (
    <Card className="w-full max-w-3xl mx-auto border border-border bg-card shadow-md">
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-450 rounded-md">
            <Cpu size={24} />
          </div>
          <div>
            <CardTitle className="text-xl font-bold text-foreground">Python Environment Check</CardTitle>
            <CardDescription className="text-muted-foreground">
              Snooze executes Python visualization scripts locally in a sandbox.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {checking || isPythonChecking ? (
          <div className="flex flex-col items-center justify-center py-6 space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <p className="text-sm text-muted-foreground">Scanning local paths for Python installation...</p>
          </div>
        ) : hasPython ? (
          <div className="space-y-4">
            <Alert className="bg-emerald-500/10 border-emerald-550/30 text-emerald-800 dark:text-emerald-350">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <AlertTitle className="font-semibold text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
                Python Detected!
                <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] border-none font-mono">
                  {pythonVersion}
                </Badge>
              </AlertTitle>
              <AlertDescription className="text-sm text-emerald-850/90 dark:text-emerald-400/90 mt-1">
                Your computer has a working Python environment. Command path: <code className="bg-emerald-500/20 text-emerald-950 dark:text-emerald-250 px-1 py-0.5 rounded font-mono text-xs">{pythonCommand}</code>
              </AlertDescription>
            </Alert>
            
            <div className="p-3 border border-border rounded-lg bg-muted/40 text-xs text-muted-foreground space-y-1">
              <span className="font-semibold text-foreground block">Recommended Packages:</span>
              <p>Snooze uses libraries such as <code className="bg-muted px-1 py-0.5 rounded">matplotlib</code>, <code className="bg-muted px-1 py-0.5 rounded">numpy</code>, <code className="bg-muted px-1 py-0.5 rounded">pandas</code>, and <code className="bg-muted px-1 py-0.5 rounded">seaborn</code>. Missing packages will be installed automatically or can be configured in settings.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Alert variant="destructive" className="bg-rose-500/10 border-rose-550/30 text-rose-800 dark:text-rose-350">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-450" />
              <AlertTitle className="font-semibold text-rose-900 dark:text-rose-200">Python 3 Not Found</AlertTitle>
              <AlertDescription className="text-sm text-rose-750 dark:text-rose-400/90 mt-1">
                Snooze could not find a local Python interpreter. Please install Python 3.8+ to generate and execute visualization scripts.
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Installation Guides</h4>
              <Accordion className="w-full border border-border rounded-lg">
                <AccordionItem value="windows" className="border-b border-border px-3">
                  <AccordionTrigger className="text-sm font-semibold py-3 text-foreground hover:no-underline">
                    Windows
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground pb-3 leading-relaxed space-y-2">
                    <p>Option 1: Open Terminal (PowerShell) and run:</p>
                    <pre className="bg-[#1A1D23] text-slate-100 p-2 rounded font-mono text-[11px] select-all">
                      winget install Python.Python.3
                    </pre>
                    <p>Option 2: Download the installer from <a href="https://www.python.org/downloads/" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 underline">python.org</a>. Make sure to check the box <b>"Add python.exe to PATH"</b> during installation.</p>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="mac" className="border-b border-border px-3">
                  <AccordionTrigger className="text-sm font-semibold py-3 text-foreground hover:no-underline">
                    macOS
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground pb-3 leading-relaxed space-y-2">
                    <p>Option 1: Open Terminal and run:</p>
                    <pre className="bg-[#1A1D23] text-slate-100 p-2 rounded font-mono text-[11px] select-all">
                      brew install python
                    </pre>
                    <p>Option 2: Download the installer from <a href="https://www.python.org/downloads/" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 underline">python.org</a> and run it.</p>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="linux" className="border-none px-3">
                  <AccordionTrigger className="text-sm font-semibold py-3 text-foreground hover:no-underline">
                    Linux
                  </AccordionTrigger>
                  <AccordionContent className="text-xs text-muted-foreground pb-3 leading-relaxed space-y-2">
                    <p>On Debian/Ubuntu systems, open a terminal and run:</p>
                    <pre className="bg-[#1A1D23] text-slate-100 p-2 rounded font-mono text-[11px] select-all">
                      sudo apt update && sudo apt install python3 python3-pip python3-venv -y
                    </pre>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-between border-t border-border pt-4 bg-muted/20 rounded-b-lg">
        <Button
          variant="outline"
          onClick={onBack}
          disabled={checking || isPythonChecking}
          className="border-border text-foreground hover:bg-muted cursor-pointer"
        >
          <ArrowLeft className="mr-2 w-4 h-4" /> Back
        </Button>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={performCheck}
            disabled={checking || isPythonChecking}
            className="border-border text-foreground hover:bg-muted cursor-pointer"
          >
            Recheck Python
          </Button>

          <Button
            onClick={onFinish}
            disabled={checking || isPythonChecking || !hasPython}
            className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm"
          >
            Finish Setup <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
