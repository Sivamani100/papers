"use client";

import React, { useState } from 'react';
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useStore } from "@/lib/store";
import { enhancePrompt } from "@/lib/gemini";
import { toast } from 'sonner';
import { 
  BarChart3, 
  TrendingUp, 
  ScatterChart, 
  Grid3X3, 
  Box, 
  Table, 
  Wand2, 
  GitFork, 
  Map, 
  Disc,
  Combine,
  Sparkles,
  Loader2
} from 'lucide-react';

interface PromptInputProps {
  onGenerate: (prompt: string, figureType: string | null) => void;
  onRefine?: (refinementPrompt: string) => void;
  disabled?: boolean;
  mode?: 'create' | 'refine';
}

interface QuickChip {
  label: string;
  value: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  promptTemplate: string;
}

export default function PromptInput({ onGenerate, onRefine, disabled, mode = 'create' }: PromptInputProps) {
  const apiKey = useStore((state) => state.apiKey);
  const selectedModel = useStore((state) => state.selectedModel);
  const [prompt, setPrompt] = useState('');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [isEnhancing, setIsEnhancing] = useState(false);

  const handleEnhance = async () => {
    if (!apiKey || !prompt.trim()) return;
    setIsEnhancing(true);
    try {
      const enhanced = await enhancePrompt(apiKey, prompt, selectedModel);
      setPrompt(enhanced);
      toast.success('Prompt optimized with scientific specs!');
    } catch (err) {
      toast.error('Failed to enhance prompt. Please check your API key/connection.');
    } finally {
      setIsEnhancing(false);
    }
  };

  const chips: QuickChip[] = [
    {
      label: 'Bar Chart',
      value: 'bar_chart',
      icon: BarChart3,
      promptTemplate: 'A bar chart comparing accuracy and F1-scores of BERT, RoBERTa, and DistilBERT models on the SQuAD dataset with error bars showing standard deviation.'
    },
    {
      label: 'Line Graph',
      value: 'line_graph',
      icon: TrendingUp,
      promptTemplate: 'A line plot showing training and validation loss curves over 100 epochs, with markers at every 10 epochs and a shaded area representing confidence intervals.'
    },
    {
      label: 'Scatter Plot',
      value: 'scatter_plot',
      icon: ScatterChart,
      promptTemplate: 'A scatter plot displaying t-SNE projections of high-dimensional embeddings for 5 clusters, colored using a colorblind-friendly palette, with cluster centroids marked.'
    },
    {
      label: 'Heatmap',
      value: 'heatmap',
      icon: Grid3X3,
      promptTemplate: 'A correlation matrix heatmap showing pearson coefficients between 8 key features of a clinical dataset, with cell annotations (values) and a warm-to-cool color gradient.'
    },
    {
      label: 'Box Plot',
      value: 'box_plot',
      icon: Box,
      promptTemplate: 'A box plot showing distribution of inference latency (ms) for PyTorch vs ONNX runtimes across batch sizes 1, 4, 8, 16, and 32.'
    },
    {
      label: 'Violin Plot',
      value: 'violin_plot',
      icon: Disc,
      promptTemplate: 'A violin plot comparing human evaluation scores across 4 different LLM summary outputs, showing the kernel density distributions and individual data points.'
    },
    {
      label: 'Confusion Matrix',
      value: 'confusion_matrix',
      icon: Grid3X3,
      promptTemplate: 'A normalized confusion matrix for a 6-class image classification model, annotated with percentages and a blues colormap.'
    },
    {
      label: 'Network Graph',
      value: 'network_graph',
      icon: GitFork,
      promptTemplate: 'A network graph illustrating citation connections between 15 core papers in graph neural networks, scaling node size by citation count.'
    },
    {
      label: 'Venn Diagram',
      value: 'venn_diagram',
      icon: Combine,
      promptTemplate: 'A Venn diagram showing overlapping sets of genes identified by 3 different RNA-Seq analysis packages (DESeq2, EdgeR, and Limma).'
    },
    {
      label: 'Architecture Diagram',
      value: 'architecture_diagram',
      icon: Map,
      promptTemplate: 'A box flow diagram showing architecture blocks: Input Image -> ResNet Backbone -> Feature Pyramid Network (FPN) -> Multi-scale Heads (Classification / Regression) -> Output Boxes.'
    }
  ];

  const handleChipClick = (chip: QuickChip) => {
    setSelectedType(chip.value);
    setPrompt(chip.promptTemplate);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim()) {
      if (mode === 'refine' && onRefine) {
        onRefine(prompt.trim());
        setPrompt('');
      } else {
        onGenerate(prompt.trim(), selectedType);
      }
    }
  };

  return (
    <div className="bg-card border border-border shadow-sm rounded-xl p-5 space-y-5">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {mode === 'refine' ? 'Request design changes / Chat' : 'Describe the figure you need'}
            </label>
            {mode !== 'refine' && (
              <button
                type="button"
                onClick={handleEnhance}
                disabled={disabled || isEnhancing || !prompt.trim() || !apiKey}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 disabled:text-muted-foreground cursor-pointer disabled:cursor-not-allowed select-none bg-blue-500/10 hover:bg-blue-500/20 px-3 py-1.5 rounded-lg transition-all"
              >
                {isEnhancing ? (
                  <>
                    <Loader2 size={13} className="animate-spin text-blue-500" />
                    Optimizing...
                  </>
                ) : (
                  <>
                    <Sparkles size={13} className="fill-current text-blue-500" />
                    AI Enhance
                  </>
                )}
              </button>
            )}
          </div>
          <Textarea
            id="prompt-textarea"
            rows={9}
            placeholder={
              mode === 'refine'
                ? "Describe what to modify (e.g., 'change the BERT bars to deep green', 'make the lines dotted', 'add gridlines', 'adjust RoBERTa value')..."
                : "E.g., A bar chart comparing F1-scores of BERT, RoBERTa, and DistilBERT on SQuAD dataset with error bars showing standard deviation..."
            }
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="border-border focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:bg-card bg-muted/40 text-foreground font-sans text-[13px] resize-none rounded-xl p-4 leading-relaxed transition-all placeholder:text-muted-foreground h-48"
            disabled={disabled || isEnhancing}
          />
        </div>

        {/* Quick Select Chips - Only visible in Create Mode */}
        {mode !== 'refine' && (
          <div className="space-y-2.5">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">Figure Type Quick-Select</span>
            <ScrollArea className="w-full whitespace-nowrap pb-2">
              <div className="flex gap-2 pb-1">
                {chips.map((chip) => {
                  const Icon = chip.icon;
                  const isSelected = selectedType === chip.value;
                  return (
                    <button
                      type="button"
                      key={chip.value}
                      onClick={() => handleChipClick(chip)}
                      disabled={disabled}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#1E293B] dark:bg-blue-600 text-white border-[#1E293B] dark:border-blue-600 shadow-sm'
                          : 'bg-card text-foreground border-border hover:border-border hover:bg-muted'
                      }`}
                    >
                      <Icon size={14} className={isSelected ? 'text-white' : 'text-muted-foreground'} />
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
        )}

        <Button
          type="submit"
          disabled={disabled || !prompt.trim()}
          className="w-full py-5 text-[13px] font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm flex items-center justify-center gap-2 rounded-xl transition-all h-11"
        >
          {mode === 'refine' ? (
            <>
              <Wand2 size={15} />
              Apply Adjustments
            </>
          ) : (
            <>
              <Wand2 size={15} className="fill-current animate-spin-slow" />
              Generate Figure
            </>
          )}
        </Button>
      </form>
    </div>
  );
}
