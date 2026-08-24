"use client";

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sparkles, Info } from 'lucide-react';
import { ClarificationQuestion, GeminiClarificationResponse } from '@/types';

interface ClarificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: GeminiClarificationResponse | null;
  onSubmit: (answers: Record<string, any>) => void;
}

export default function ClarificationDialog({
  open,
  onOpenChange,
  data,
  onSubmit,
}: ClarificationDialogProps) {
  const [answers, setAnswers] = useState<Record<string, any>>({});

  // Populate default values when questions change
  useEffect(() => {
    if (data?.questions) {
      const defaults: Record<string, any> = {};
      data.questions.forEach((q) => {
        if (q.type === 'checkbox') {
          defaults[q.id] = [];
        } else if (q.type === 'slider') {
          defaults[q.id] = q.min !== undefined ? q.min : 300;
        } else if (q.type === 'radio' || q.type === 'select') {
          defaults[q.id] = q.options && q.options.length > 0 ? q.options[0] : '';
        } else {
          defaults[q.id] = '';
        }
      });
      setAnswers(defaults);
    }
  }, [data]);

  if (!data) return null;

  const handleTextChange = (id: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  const handleSelectChange = (id: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  const handleRadioChange = (id: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  const handleCheckboxChange = (id: string, option: string, checked: boolean) => {
    setAnswers((prev) => {
      const current = prev[id] || [];
      const updated = checked
        ? [...current, option]
        : current.filter((item: string) => item !== option);
      return { ...prev, [id]: updated };
    });
  };

  const handleSliderChange = (id: string, value: number[] | number | readonly number[] | any) => {
    const val = Array.isArray(value) ? value[0] : (typeof value === 'number' ? value : value[0]);
    setAnswers((prev) => ({ ...prev, [id]: val }));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(answers);
  };

  const renderQuestionInput = (q: ClarificationQuestion) => {
    switch (q.type) {
      case 'select':
        return (
          <div className="space-y-1.5">
            <Select
              value={answers[q.id] || ''}
              onValueChange={(val) => handleSelectChange(q.id, val)}
            >
              <SelectTrigger className="w-full bg-card border-border text-foreground">
                <SelectValue placeholder="Select an option" />
              </SelectTrigger>
              <SelectContent>
                {q.options?.map((opt) => (
                  <SelectItem key={opt} value={opt} className="cursor-pointer">
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );

      case 'radio':
        return (
          <div className="space-y-1.5">
            <RadioGroup
              value={answers[q.id] || ''}
              onValueChange={(val) => handleRadioChange(q.id, val)}
              className="grid grid-cols-1 md:grid-cols-2 gap-2"
            >
              {q.options?.map((opt) => (
                <div
                  key={opt}
                  className={`flex items-center space-x-2 border rounded-lg p-3 transition-colors bg-card ${
                    answers[q.id] === opt 
                      ? 'border-blue-500 bg-blue-500/10' 
                      : 'border-border hover:bg-muted'
                  }`}
                >
                  <RadioGroupItem value={opt} id={`${q.id}-${opt}`} className="cursor-pointer text-blue-600" />
                  <Label htmlFor={`${q.id}-${opt}`} className="cursor-pointer text-xs text-foreground font-medium leading-none flex-1">
                    {opt}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        );

      case 'checkbox':
        return (
          <div className="space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {q.options?.map((opt) => {
                const isChecked = (answers[q.id] || []).includes(opt);
                return (
                  <div
                    key={opt}
                    className={`flex items-center space-x-2 border rounded-lg p-3 bg-card transition-colors ${
                      isChecked 
                        ? 'border-blue-500 bg-blue-500/10' 
                        : 'border-border hover:bg-muted'
                    }`}
                  >
                    <Checkbox
                      id={`${q.id}-${opt}`}
                      checked={isChecked}
                      onCheckedChange={(checked) => 
                        handleCheckboxChange(q.id, opt, checked === true)
                      }
                      className="cursor-pointer text-blue-600"
                    />
                    <Label htmlFor={`${q.id}-${opt}`} className="cursor-pointer text-xs text-foreground font-medium leading-none flex-1">
                      {opt}
                    </Label>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 'textarea':
        return (
          <div className="space-y-1.5">
            <Textarea
              placeholder={q.placeholder || 'Type here...'}
              value={answers[q.id] || ''}
              onChange={(e) => handleTextChange(q.id, e.target.value)}
              className="bg-card border-border text-foreground min-h-[80px]"
            />
          </div>
        );

      case 'slider':
        const minVal = q.min !== undefined ? q.min : 150;
        const maxVal = q.max !== undefined ? q.max : 1200;
        const currentVal = answers[q.id] !== undefined ? answers[q.id] : minVal;
        return (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Min: {minVal}</span>
              <span className="font-semibold text-foreground bg-muted px-2 py-0.5 rounded font-mono">
                {currentVal} DPI
              </span>
              <span>Max: {maxVal}</span>
            </div>
            <Slider
              min={minVal}
              max={maxVal}
              step={150}
              value={[currentVal]}
              onValueChange={(val) => handleSliderChange(q.id, val)}
              className="cursor-pointer"
            />
          </div>
        );

      case 'input':
      default:
        return (
          <div className="space-y-1.5">
            <Input
              type="text"
              placeholder={q.placeholder || 'Specify...'}
              value={answers[q.id] || ''}
              onChange={(e) => handleTextChange(q.id, e.target.value)}
              className="bg-card border-border text-foreground"
            />
          </div>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] w-full max-h-[85vh] flex flex-col p-6 rounded-xl border border-border shadow-xl bg-background overflow-hidden">
        <DialogHeader className="space-y-1.5 pb-4 border-b border-border">
          <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-450 fill-current" />
            A few quick questions
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Help me make this figure perfect for your publication context.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleFormSubmit} className="flex-1 min-h-0 overflow-hidden flex flex-col space-y-4 pt-4">
          <div className="flex-1 overflow-y-auto pr-3 min-h-0 space-y-5 pb-4">
            {/* understood Intent box */}
            <Card className="border border-border shadow-sm bg-card overflow-hidden">
              <CardContent className="flex items-start gap-3 p-4">
                <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg shrink-0">
                  <Info size={18} />
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Detected Figure Intent</span>
                  <p className="text-sm font-medium text-foreground leading-normal">
                    "{data.understood_intent}"
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Dynamic Questions List */}
            <div className="space-y-5">
              {data.questions.map((q, index) => (
                <div key={q.id} className="space-y-2">
                  <Label className="text-sm font-semibold text-foreground/90 flex items-center">
                    {q.question}
                    {q.required && <span className="text-red-500 ml-1 font-bold">*</span>}
                  </Label>
                  {renderQuestionInput(q)}
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-border flex items-center justify-end gap-2 bg-background">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-border text-foreground hover:bg-muted cursor-pointer text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm text-xs font-medium"
            >
              Generate Figure →
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
