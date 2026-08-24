"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  Clock, 
  Trash2, 
  RotateCw, 
  ChevronDown, 
  ChevronUp, 
  FileCode2,
  Sparkles,
  History,
  Info,
  FileText
} from 'lucide-react';
import { toast } from 'sonner';
import { GenerationRecord, PaperHistoryRecord } from '@/types';

export default function HistoryPage() {
  const router = useRouter();
  
  // Store values
  const history = useStore((state) => state.history);
  const paperHistory = useStore((state) => state.paperHistory);
  const deleteFromHistory = useStore((state) => state.deleteFromHistory);
  const deletePaperFromHistory = useStore((state) => state.deletePaperFromHistory);
  const setGeneratedScript = useStore((state) => state.setGeneratedScript);
  const setStorePrompt = useStore((state) => state.setCurrentPrompt);
  const setStoreFigureType = useStore((state) => state.setFigureType);
  const setStoreImage = useStore((state) => state.setCurrentImage);
  const setActivePaper = useStore((state) => state.setActivePaper);
  
  // Tabs and expansion states
  const [activeTab, setActiveTab] = useState<'figures' | 'papers'>('figures');
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [expandedPapers, setExpandedPapers] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleExpandPaper = (id: string) => {
    setExpandedPapers(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Figure history handlers
  const handleLoadInWorkspace = (item: GenerationRecord) => {
    setStorePrompt(item.prompt);
    setStoreFigureType(item.figureType);
    setGeneratedScript(item.script);
    setStoreImage(item.imageData, item.imagePath);
    toast.success('Loaded back to workspace!');
    router.push('/');
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this history record?')) {
      await deleteFromHistory(id);
      toast.success('Record deleted.');
    }
  };

  // Paper history handlers
  const handleRestorePaper = (item: PaperHistoryRecord) => {
    setActivePaper(item);
    router.push('/idea-to-paper');
  };

  const handleDeletePaper = async (id: string) => {
    if (confirm('Delete this paper draft?')) {
      await deletePaperFromHistory(id);
      toast.success('Paper draft deleted.');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto h-full flex flex-col overflow-hidden">
      
      {/* Page Header */}
      <div className="flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-4.5 rounded-xl">
            <History size={32} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Workspace History</h1>
            <p className="text-xs text-muted-foreground">Timeline of all your previously compiled figures and paper drafts.</p>
          </div>
        </div>
      </div>

      {/* Tabs Selector */}
      <div className="flex border-b border-border shrink-0 select-none">
        <button
          onClick={() => setActiveTab('figures')}
          className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'figures'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 font-bold'
              : 'border-transparent text-muted-foreground hover:text-foreground font-medium'
          }`}
        >
          <Sparkles size={14} />
          Figures ({history.length})
        </button>
        <button
          onClick={() => setActiveTab('papers')}
          className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'papers'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 font-bold'
              : 'border-transparent text-muted-foreground hover:text-foreground font-medium'
          }`}
        >
          <FileText size={14} />
          Paper Drafts ({paperHistory.length})
        </button>
      </div>

      {/* History Timeline list */}
      <div className="flex-1 h-0 min-h-0 overflow-auto pr-1">
        {activeTab === 'figures' ? (
          history.length === 0 ? (
            <div className="h-[350px] border-2 border-dashed border-border rounded-xl flex flex-col items-center justify-center text-center p-6 bg-card animate-in fade-in duration-200">
              <div className="p-4 bg-muted text-muted-foreground rounded-full mb-3">
                <Clock size={40} />
              </div>
              <h3 className="font-semibold text-foreground">No generation history</h3>
              <p className="text-xs text-muted-foreground max-w-xs mt-1 leading-normal">
                Your historical generations will appear here. Start creating figures on the home dashboard.
              </p>
              <Button onClick={() => router.push('/')} className="mt-4 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm text-xs px-4">
                Create a figure
              </Button>
            </div>
          ) : (
            <div className="relative border-l border-border ml-4 pl-6 space-y-6 pb-6 animate-in fade-in duration-200">
              {history.map((item) => {
                const isExpanded = expandedItems[item.id] || false;
                
                return (
                  <div key={item.id} className="relative">
                    {/* Timeline bullet dot */}
                    <span className="absolute -left-[31px] top-1.5 flex items-center justify-center w-5.5 h-5.5 rounded-full bg-blue-500/10 dark:bg-blue-950/40 border border-blue-200/50 dark:border-blue-900/40 shadow-sm text-blue-600 dark:text-blue-400">
                      <Sparkles size={10} className="fill-current" />
                    </span>

                    <Card className="border border-border shadow-sm bg-card rounded-xl overflow-hidden hover:border-border/80 transition-colors">
                      <CardHeader className="p-4 flex flex-row items-start justify-between gap-4 pb-3">
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <span className="text-[10px] text-muted-foreground font-semibold font-mono tracking-wider block">
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                          <h3 className="font-semibold text-foreground text-sm leading-snug antialiased" title={item.prompt}>
                            {item.prompt.length > 180 ? `${item.prompt.substring(0, 180)}...` : item.prompt}
                          </h3>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline" className="text-[9px] uppercase font-semibold font-mono tracking-wider text-muted-foreground border-border px-2 rounded-md">
                              {item.figureType.replace('_', ' ')}
                            </Badge>
                            <Badge variant="outline" className="text-[9px] uppercase font-semibold font-mono tracking-wider text-muted-foreground border-border px-2 rounded-md">
                              {item.publication.split(' / ')[0]}
                            </Badge>
                          </div>
                        </div>

                        {/* Small Thumbnail preview */}
                        <div className="w-20 h-20 bg-muted/40 border border-border rounded-lg overflow-hidden shrink-0 flex items-center justify-center">
                          <img
                            src={item.imageData}
                            alt="Thumbnail"
                            className="w-full h-full object-contain cursor-zoom-in"
                            onClick={() => handleLoadInWorkspace(item)}
                          />
                        </div>
                      </CardHeader>

                      {/* Script Collapsible */}
                      <CardContent className="px-4 py-2 border-t border-border/50">
                        <Collapsible open={isExpanded} onOpenChange={() => toggleExpand(item.id)}>
                          <CollapsibleTrigger className="h-8 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer w-full justify-between px-2 rounded-lg flex items-center border-none outline-none bg-transparent">
                            <span className="flex items-center gap-1.5 font-semibold text-[11px]">
                              <FileCode2 size={13} />
                              {isExpanded ? 'Hide Python script' : 'View Python script'}
                            </span>
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </CollapsibleTrigger>
                          <CollapsibleContent className="pt-2">
                            <div className="border border-border rounded-lg overflow-hidden">
                              <pre className="p-3 bg-slate-900 text-slate-100 font-mono text-[11px] max-h-[220px] overflow-auto leading-normal">
                                <code>{item.script}</code>
                              </pre>
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      </CardContent>

                      {/* Actions footer */}
                      <CardFooter className="px-4 py-2 bg-muted/20 border-t border-border/50 flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground font-mono font-medium">{item.dpi} DPI • .{item.format.toUpperCase()}</span>
                        
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(item.id)}
                            className="h-7 text-xs text-rose-650 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer px-2 rounded-md flex items-center gap-1"
                          >
                            <Trash2 size={12} />
                            Delete
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleLoadInWorkspace(item)}
                            className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white cursor-pointer px-2.5 rounded-md flex items-center gap-1 shadow-sm font-semibold"
                          >
                            <RotateCw size={12} />
                            Restore
                          </Button>
                        </div>
                      </CardFooter>
                    </Card>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          paperHistory.length === 0 ? (
            <div className="h-[350px] border-2 border-dashed border-border rounded-xl flex flex-col items-center justify-center text-center p-6 bg-card animate-in fade-in duration-200">
              <div className="p-4 bg-muted text-muted-foreground rounded-full mb-3">
                <FileText size={40} />
              </div>
              <h3 className="font-semibold text-foreground">No paper history</h3>
              <p className="text-xs text-muted-foreground max-w-xs mt-1 leading-normal">
                Your drafted manuscripts and literature analyses will appear here. Start compiling papers in the Idea to Paper view.
              </p>
              <Button onClick={() => router.push('/idea-to-paper')} className="mt-4 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm text-xs px-4">
                Compile a paper
              </Button>
            </div>
          ) : (
            <div className="relative border-l border-border ml-4 pl-6 space-y-6 pb-6 animate-in fade-in duration-200">
              {paperHistory.map((item) => {
                const isExpanded = expandedPapers[item.id] || false;
                const refLogCount = item.refinementHistory ? item.refinementHistory.length : 0;
                const hasGaps = item.noveltyData?.identified_gaps?.length > 0;
                
                return (
                  <div key={item.id} className="relative">
                    {/* Timeline bullet dot */}
                    <span className="absolute -left-[31px] top-1.5 flex items-center justify-center w-5.5 h-5.5 rounded-full bg-emerald-500/10 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-900/40 shadow-sm text-emerald-600 dark:text-emerald-400">
                      <FileText size={10} />
                    </span>

                    <Card className="border border-border shadow-sm bg-card rounded-xl overflow-hidden hover:border-border/80 transition-colors">
                      <CardHeader className="p-4 flex flex-row items-start justify-between gap-4 pb-3">
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <span className="text-[10px] text-muted-foreground font-semibold font-mono tracking-wider block">
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                          <h3 className="font-bold text-foreground text-sm leading-snug antialiased" title={item.title}>
                            {item.title || 'Untitled Research Draft'}
                          </h3>
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-1 select-text leading-relaxed">
                            <strong className="text-foreground/80">Concept: </strong>
                            {item.concept}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline" className="text-[9px] uppercase font-semibold font-mono tracking-wider text-muted-foreground border-border px-2 rounded-md bg-muted/50">
                              {item.venue}
                            </Badge>
                            {refLogCount > 0 && (
                              <Badge variant="outline" className="text-[9px] uppercase font-semibold font-mono tracking-wider text-blue-600 dark:text-blue-400 border-blue-200/40 dark:border-blue-900/40 px-2 rounded-md bg-blue-500/5">
                                {refLogCount} Refinement{refLogCount > 1 ? 's' : ''}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardHeader>

                      {/* Details Collapsible */}
                      <CardContent className="px-4 py-2 border-t border-border/50">
                        <Collapsible open={isExpanded} onOpenChange={() => toggleExpandPaper(item.id)}>
                          <CollapsibleTrigger className="h-8 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer w-full justify-between px-2 rounded-lg flex items-center border-none outline-none bg-transparent">
                            <span className="flex items-center gap-1.5 font-semibold text-[11px]">
                              <Info size={13} />
                              {isExpanded ? 'Hide draft details' : 'View draft details & logs'}
                            </span>
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </CollapsibleTrigger>
                          <CollapsibleContent className="pt-2.5 space-y-3 pb-2 select-text">
                            {hasGaps && (
                              <div className="space-y-1.5">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Identified Novelty Gaps:</span>
                                <div className="space-y-1 pl-1">
                                  {item.noveltyData.identified_gaps.map((gap: string, gIdx: number) => (
                                    <div key={gIdx} className="text-xs text-foreground/90 flex gap-1.5 items-start">
                                      <span className="text-emerald-500 font-bold mt-0.5">•</span>
                                      <span>{gap}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {refLogCount > 0 && (
                              <div className="space-y-1.5">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Refinement Log History:</span>
                                <div className="border border-border rounded-lg bg-slate-950/20 dark:bg-slate-950/50 p-2.5 max-h-[180px] overflow-auto space-y-2.5 font-mono text-[10.5px]">
                                  {item.refinementHistory.map((h, hIdx) => (
                                    <div key={hIdx} className="leading-relaxed">
                                      <span className="font-bold text-blue-600 dark:text-blue-450 capitalize mr-1">{h.role}:</span>
                                      <span className="text-muted-foreground">{h.content}</span>
                                      <span className="text-[9px] text-slate-500 block mt-0.5 font-mono">
                                        {new Date(h.timestamp).toLocaleTimeString()}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </CollapsibleContent>
                        </Collapsible>
                      </CardContent>

                      {/* Actions footer */}
                      <CardFooter className="px-4 py-2 bg-muted/20 border-t border-border/50 flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground font-mono font-medium">
                          {item.draftData?.pages?.length || 0} Pages Preview Compiled
                        </span>
                        
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeletePaper(item.id)}
                            className="h-7 text-xs text-rose-650 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer px-2 rounded-md flex items-center gap-1"
                          >
                            <Trash2 size={12} />
                            Delete
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleRestorePaper(item)}
                            className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer px-2.5 rounded-md flex items-center gap-1 shadow-sm font-semibold"
                          >
                            <RotateCw size={12} />
                            Restore
                          </Button>
                        </div>
                      </CardFooter>
                    </Card>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>
    </div>
  );
}

