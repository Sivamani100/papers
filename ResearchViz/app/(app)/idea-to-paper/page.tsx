"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useStore } from "@/lib/store";
import { useRouter } from 'next/navigation';
import { 
  getMarketNoveltyGaps, 
  generatePaperDraft, 
  refinePaperDraft,
  MarketNoveltyResponse, 
  PaperDraftResponse,
  PaperElement,
  PaperPage
} from "@/lib/gemini";
import { electronBridge } from "@/lib/electron-bridge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Document, 
  Packer, 
  Paragraph, 
  TextRun, 
  AlignmentType,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  BorderStyle,
  WidthType,
  SectionType
} from "docx";
import { 
  BookOpen, 
  Sparkles, 
  Loader2, 
  FileText, 
  Download, 
  CheckCircle2, 
  ArrowRight,
  TrendingUp,
  Award,
  Layers,
  MessageSquare,
  Send,
  X,
  ChevronDown,
  ChevronUp,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { toast } from 'sonner';

// Helper to render Booktabs styled academic tables
function BooktabsTable({ element }: { element: PaperElement }) {
  const { caption, headers = [], rows = [] } = element;
  return (
    <div className="my-5 w-full flex flex-col select-text font-serif">
      <div className="text-[10.5px] font-serif text-slate-800 font-bold mb-1 text-left uppercase tracking-tight">
        {caption}
      </div>
      <div className="w-full overflow-x-auto border-t-2 border-b-2 border-black">
        <table className="w-full text-[11px] font-serif text-black border-collapse">
          <thead>
            <tr className="border-b border-black">
              {headers.map((h, idx) => (
                <th key={idx} className="py-1 px-2 text-center font-bold font-serif">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIdx) => (
              <tr key={rowIdx}>
                {row.map((cell, cellIdx) => (
                  <td key={cellIdx} className="py-1 px-2 text-center font-serif text-slate-900">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Helper to render high-fidelity SVG academic diagrams
function AcademicFigure({ element }: { element: PaperElement }) {
  const { caption, figureType, figureData } = element;
  
  const renderSVG = () => {
    switch (figureType) {
      case 'flowchart': {
        const layers = figureData?.layers || [];
        const connections = figureData?.connections || [];
        return (
          <svg className="w-full h-full" viewBox="0 0 450 120">
            {connections.map((c: any, idx: number) => {
              const fromIdx = layers.findIndex((l: any) => l.name === c.from);
              const toIdx = layers.findIndex((l: any) => l.name === c.to);
              if (fromIdx !== -1 && toIdx !== -1) {
                const x1 = 30 + fromIdx * 90 + 60;
                const y1 = 60;
                const x2 = 30 + toIdx * 90;
                const y2 = 60;
                return (
                  <g key={idx}>
                    <line x1={x1} y1={y1} x2={x2 - 6} y2={y2} stroke="#334155" strokeWidth="1.5" strokeDasharray={c.dash ? "3 3" : "0"} />
                    <polygon points={`${x2},${y2} ${x2-5},${y2-2.5} ${x2-5},${y2+2.5}`} fill="#334155" />
                  </g>
                );
              }
              return null;
            })}
            {layers.map((node: any, idx: number) => {
              const x = 30 + idx * 90;
              const y = 40;
              return (
                <g key={idx}>
                  <rect x={x} y={y} width="60" height="40" rx="4" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.2" />
                  <text x={x + 30} y={y + 23} textAnchor="middle" className="text-[7.5px] font-sans font-bold fill-slate-800">
                    {node.name}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }
      case 'architecture': {
        const layers = figureData?.layers || [];
        const connections = figureData?.connections || [];
        return (
          <svg className="w-full h-full" viewBox="0 0 450 130">
            {connections.map((c: any, idx: number) => {
              const fromIdx = layers.findIndex((l: any) => l.name === c.from);
              const toIdx = layers.findIndex((l: any) => l.name === c.to);
              if (fromIdx !== -1 && toIdx !== -1) {
                const x1 = 20 + fromIdx * 80 + 55;
                const y1 = 65;
                const x2 = 20 + toIdx * 80;
                const y2 = 65;
                return (
                  <g key={idx}>
                    <line x1={x1} y1={y1} x2={x2 - 6} y2={y2} stroke="#334155" strokeWidth="1.5" />
                    <polygon points={`${x2},${y2} ${x2-5},${y2-2.5} ${x2-5},${y2+2.5}`} fill="#334155" />
                  </g>
                );
              }
              return null;
            })}
            {layers.map((layer: any, idx: number) => {
              const x = 20 + idx * 80;
              const y = 30;
              const col = layer.color === 'blue' ? 'stroke-blue-700 fill-blue-50/80' 
                        : layer.color === 'indigo' ? 'stroke-indigo-700 fill-indigo-50/80'
                        : layer.color === 'purple' ? 'stroke-purple-700 fill-purple-50/80'
                        : layer.color === 'violet' ? 'stroke-violet-700 fill-violet-50/80'
                        : 'stroke-emerald-700 fill-emerald-50/80';
              return (
                <g key={idx}>
                  <rect x={x} y={y} width="55" height="70" rx="4" strokeWidth="1.5" className={col} />
                  <text x={x + 27.5} y={y + 38} textAnchor="middle" className="text-[7.5px] font-sans font-bold fill-slate-800">
                    {layer.name}
                  </text>
                  <line x1={x + 8} y1={y + 50} x2={x + 47} y2={y + 50} stroke="#94A3B8" strokeWidth="0.8" strokeDasharray="1.5 1.5" />
                  <line x1={x + 8} y1={y + 56} x2={x + 47} y2={y + 56} stroke="#94A3B8" strokeWidth="0.8" strokeDasharray="1.5 1.5" />
                </g>
              );
            })}
          </svg>
        );
      }
      case 'bar_chart': {
        const labels = figureData?.labels || ['A', 'B', 'C', 'D'];
        const values = figureData?.values || [10, 20, 30, 40];
        const maxVal = Math.max(...values, 10);
        return (
          <svg className="w-full h-full" viewBox="0 0 450 130">
            <line x1="40" y1="15" x2="40" y2="105" stroke="#000" strokeWidth="1.2" />
            <line x1="40" y1="105" x2="420" y2="105" stroke="#000" strokeWidth="1.2" />
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
              const y = 105 - ratio * 85;
              const val = (ratio * maxVal).toFixed(1);
              return (
                <g key={idx}>
                  <line x1="36" y1={y} x2="420" y2={y} stroke="#E2E8F0" strokeWidth="0.8" strokeDasharray="1.5 1.5" />
                  <text x="32" y={y + 2.5} textAnchor="end" className="text-[7px] font-sans font-medium fill-slate-500">{val}</text>
                </g>
              );
            })}
            {labels.map((lbl: string, idx: number) => {
              const gap = (380) / labels.length;
              const x = 55 + idx * gap;
              const height = (values[idx] / maxVal) * 85;
              const y = 105 - height;
              return (
                <g key={idx}>
                  <rect x={x} y={y} width={gap * 0.5} height={height} fill="#3B82F6" stroke="#1D4ED8" strokeWidth="0.8" />
                  <text x={x + (gap * 0.5) / 2} y="115" textAnchor="middle" className="text-[7px] font-sans font-semibold fill-slate-600">{lbl}</text>
                  <text x={x + (gap * 0.5) / 2} y={y - 3} textAnchor="middle" className="text-[7px] font-sans font-bold fill-slate-800">{values[idx]}</text>
                </g>
              );
            })}
          </svg>
        );
      }
      case 'line_chart': {
        const datasets = figureData?.datasets || [];
        const xAxis = figureData?.xAxis || 'X Axis';
        const yAxis = figureData?.yAxis || 'Y Axis';
        let allPoints: any[] = [];
        datasets.forEach((d: any) => {
          if (Array.isArray(d.data)) {
            allPoints = [...allPoints, ...d.data];
          }
        });
        const xValues = allPoints.map((p: any) => p[0]);
        const yValues = allPoints.map((p: any) => p[1]);
        const minX = Math.min(...xValues, 0);
        const maxX = Math.max(...xValues, 100);
        const minY = Math.min(...yValues, 0);
        const maxY = Math.max(...yValues, 100);

        const mapX = (xVal: number) => 40 + ((xVal - minX) / (maxX - minX || 1)) * 360;
        const mapY = (yVal: number) => 105 - ((yVal - minY) / (maxY - minY || 1)) * 85;

        return (
          <svg className="w-full h-full" viewBox="0 0 450 130">
            <line x1="40" y1="15" x2="40" y2="105" stroke="#000" strokeWidth="1.2" />
            <line x1="40" y1="105" x2="420" y2="105" stroke="#000" strokeWidth="1.2" />
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
              const yVal = minY + ratio * (maxY - minY);
              const y = mapY(yVal);
              return (
                <g key={idx}>
                  <line x1="36" y1={y} x2="420" y2={y} stroke="#E2E8F0" strokeWidth="0.8" strokeDasharray="1.5 1.5" />
                  <text x="32" y={y + 2.5} textAnchor="end" className="text-[7px] font-sans font-medium fill-slate-500">{yVal.toFixed(1)}</text>
                </g>
              );
            })}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
              const xVal = minX + ratio * (maxX - minX);
              const x = mapX(xVal);
              return (
                <g key={idx}>
                  <line x1={x} y1="105" x2={x} y2="109" stroke="#000" strokeWidth="1" />
                  <text x={x} y="117" textAnchor="middle" className="text-[7px] font-sans font-medium fill-slate-500">{xVal.toFixed(0)}</text>
                </g>
              );
            })}
            {datasets.map((ds: any, dsIdx: number) => {
              const pts = ds.data || [];
              const color = ds.color === 'blue' ? '#2563EB' : ds.color === 'emerald' ? '#059669' : '#475569';
              let pathD = '';
              pts.forEach((pt: any, ptIdx: number) => {
                const px = mapX(pt[0]);
                const py = mapY(pt[1]);
                if (ptIdx === 0) pathD = `M ${px} ${py}`;
                else pathD += ` L ${px} ${py}`;
              });
              return (
                <g key={dsIdx}>
                  <path d={pathD} fill="none" stroke={color} strokeWidth="1.5" />
                  {pts.map((pt: any, ptIdx: number) => (
                    <circle key={ptIdx} cx={mapX(pt[0])} cy={mapY(pt[1])} r="2.5" fill={color} stroke="#FFF" strokeWidth="0.8" />
                  ))}
                </g>
              );
            })}
            <g transform="translate(340, 20)">
              {datasets.map((ds: any, dsIdx: number) => {
                const color = ds.color === 'blue' ? '#2563EB' : ds.color === 'emerald' ? '#059669' : '#475569';
                const y = dsIdx * 10;
                return (
                  <g key={dsIdx}>
                    <rect x="0" y={y} width="8" height="5" fill={color} />
                    <text x="12" y={y + 5} className="text-[7px] font-sans font-semibold fill-slate-600">{ds.label}</text>
                  </g>
                );
              })}
            </g>
          </svg>
        );
      }
      default:
        return <div className="text-[8px] text-slate-400">[Figure: {caption}]</div>;
    }
  };

  return (
    <div className="my-5 w-full flex flex-col items-center select-text font-serif">
      <div className="w-full h-32 flex items-center justify-center border border-slate-200 bg-slate-50/50 rounded-sm">
        {renderSVG()}
      </div>
      <div className="mt-2 text-[10px] font-serif text-slate-700 italic text-center px-4 leading-snug">
        {caption}
      </div>
    </div>
  );
}

// Function to partition elements for multi-column render flows
function getPageColumnElements(elements: PaperElement[], layout: 'single-column' | 'two-column') {
  const fullWidth = elements.filter(el => el.type === 'title_block' || el.type === 'abstract');
  const columnContent = elements.filter(el => el.type !== 'title_block' && el.type !== 'abstract');
  
  if (layout === 'single-column') {
    return { fullWidth, leftCol: columnContent, rightCol: [] };
  } else {
    const half = Math.ceil(columnContent.length / 2);
    const leftCol = columnContent.slice(0, half);
    const rightCol = columnContent.slice(half);
    return { fullWidth, leftCol, rightCol };
  }
}

export default function IdeaToPaperPage() {
  const router = useRouter();
  const store = useStore();
  const apiKey = store.apiKey;
  const selectedModel = store.selectedModel;

  // Form states
  const [concept, setConcept] = useState('');
  const [venue, setVenue] = useState('arXiv preprint only');
  
  // Pipeline states
  const [status, setStatus] = useState<'idle' | 'analyzing_gaps' | 'gaps_ready' | 'drafting' | 'draft_ready'>('idle');
  const [noveltyData, setNoveltyData] = useState<MarketNoveltyResponse | null>(null);
  const [draftData, setDraftData] = useState<PaperDraftResponse | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [paperLogs, setPaperLogs] = useState<string[]>([]);
  const [showLogs, setShowLogs] = useState(true);
  const [zoom, setZoom] = useState(100);

  // Refinement drawer states
  const [refinementInput, setRefinementInput] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [refinementHistory, setRefinementHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string; timestamp: Date }>>([]);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const logContainerRef = useRef<HTMLDivElement>(null);

  // Paper History tracking
  const [currentPaperId, setCurrentPaperId] = useState<string | null>(null);

  // Hydrate from activePaper if selected in history
  useEffect(() => {
    if (store.activePaper) {
      const paper = store.activePaper;
      setConcept(paper.concept);
      setVenue(paper.venue);
      setNoveltyData(paper.noveltyData);
      setDraftData(paper.draftData);
      setCurrentPaperId(paper.id);
      
      if (paper.refinementHistory) {
        const mapped = paper.refinementHistory.map(h => ({
          role: h.role as 'user' | 'assistant',
          content: h.content,
          timestamp: new Date(h.timestamp)
        }));
        setRefinementHistory(mapped);
      } else {
        setRefinementHistory([]);
      }

      if (paper.draftData) {
        setStatus('draft_ready');
      } else if (paper.noveltyData) {
        setStatus('gaps_ready');
      } else {
        setStatus('idle');
      }

      store.setActivePaper(null);
      toast.success('Restored paper draft from history!');
    }
  }, [store.activePaper, store]);

  // Helper to save paper draft to history
  const savePaperDraftToHistory = async (
    updatedDraft: PaperDraftResponse,
    updatedRefinement?: Array<{ role: 'user' | 'assistant'; content: string; timestamp: Date }>
  ) => {
    const historyList = updatedRefinement || refinementHistory;
    const serializedHistory = historyList.map(h => ({
      role: h.role,
      content: h.content,
      timestamp: h.timestamp.toISOString()
    }));

    if (!currentPaperId) {
      try {
        const newRecord = await store.addPaperToHistory({
          concept,
          venue,
          title: updatedDraft.title || 'Untitled Draft',
          draftData: updatedDraft,
          noveltyData: noveltyData!,
          refinementHistory: serializedHistory
        });
        setCurrentPaperId(newRecord.id);
        setPaperLogs(prev => [...prev, `[Compiler] Created new paper history entry: ${newRecord.id}`]);
      } catch (err) {
        console.error('Failed to create paper history entry:', err);
      }
    } else {
      try {
        await store.updatePaperInHistory(currentPaperId, {
          title: updatedDraft.title || 'Untitled Draft',
          draftData: updatedDraft,
          refinementHistory: serializedHistory
        });
        setPaperLogs(prev => [...prev, `[Compiler] Updated paper history entry: ${currentPaperId}`]);
      } catch (err) {
        console.error('Failed to update paper history entry:', err);
      }
    }
  };

  // Redirect if API key is missing
  useEffect(() => {
    if (store.isHydrated && !apiKey && selectedModel !== 'llama3.2') {
      toast.error('API key missing. Redirecting to onboarding...');
      router.push('/onboarding');
    }
  }, [apiKey, selectedModel, store.isHydrated, router]);

  // Scroll refinement chat history
  useEffect(() => {
    if (chatContainerRef.current) {
      const viewport = chatContainerRef.current.querySelector('[data-slot="scroll-area-viewport"]');
      if (viewport) {
        viewport.scrollTop = viewport.scrollHeight;
      }
    }
  }, [refinementHistory]);

  // Scroll compiler logs to bottom
  useEffect(() => {
    if (logContainerRef.current) {
      const viewport = logContainerRef.current.querySelector('[data-slot="scroll-area-viewport"]');
      if (viewport) {
        viewport.scrollTop = viewport.scrollHeight;
      }
    }
  }, [paperLogs, showLogs]);

  const handleFindGaps = async () => {
    if (!concept.trim()) {
      toast.error('Please describe your research concept.');
      return;
    }
    if (!apiKey && selectedModel !== 'llama3.2') return;

    setPaperLogs([
      `[Compiler] Initializing literature analysis for concept...`,
      `[Compiler] Target publication venue selected: ${venue}`,
      `[Compiler] Sending request to Gemini AI (${selectedModel})...`
    ]);
    setStatus('analyzing_gaps');
    setShowLogs(true);
    
    try {
      const data = await getMarketNoveltyGaps(apiKey || '', concept, venue, selectedModel);
      setNoveltyData(data);
      setStatus('gaps_ready');
      setPaperLogs(prev => [
        ...prev,
        `[Compiler] Received literature validation response successfully.`,
        `[Compiler] Found ${data.identified_gaps.length} literature gaps in state-of-the-art.`,
        `[Compiler] Suggested novelty angle: "${data.novelty_angle.substring(0, 80)}..."`,
        `[Compiler] Novelty validation complete. Ready for draft compiler.`
      ]);
      toast.success('Literature gaps analyzed successfully!');
    } catch (err: any) {
      console.error(err);
      setPaperLogs(prev => [
        ...prev,
        `[Error] Gaps analysis failed: ${err.message || 'Unknown error'}`
      ]);
      toast.error(err.message || 'Failed to analyze gaps.');
      setStatus('idle');
    }
  };

  const handleDraftPaper = async () => {
    if (!noveltyData || (!apiKey && selectedModel !== 'llama3.2')) return;

    setPaperLogs(prev => [
      ...prev,
      `[Compiler] Initiating full manuscript drafting pipeline...`,
      `[Compiler] Compiling standard document structure for ${venue}...`,
      `[Compiler] Generating Section 1: Introduction...`
    ]);
    setStatus('drafting');
    setShowLogs(true);
    
    // Simulate compilation log ticks
    const ticks = [
      `[Compiler] Generating Section 2: Related Work...`,
      `[Compiler] Generating Section 3: Proposed Methodology...`,
      `[Compiler] Generating Section 4: Experiments & Results...`,
      `[Compiler] Generating Section 5: Conclusion & Future Work...`
    ];
    let tickIdx = 0;
    const interval = setInterval(() => {
      if (tickIdx < ticks.length) {
        setPaperLogs(prev => [...prev, ticks[tickIdx]]);
        tickIdx++;
      } else {
        clearInterval(interval);
      }
    }, 2000);

    try {
      const data = await generatePaperDraft(
        apiKey || '',
        concept,
        noveltyData.identified_gaps,
        venue,
        selectedModel,
        (msg) => setPaperLogs(prev => [...prev, msg])
      );
      clearInterval(interval);
      setDraftData(data);
      setStatus('draft_ready');
      setShowLogs(false); // Hide the terminal logs panel when compilation completes successfully
      setPaperLogs(prev => [
        ...prev,
        `[Compiler] Section drafts compiled successfully.`,
        `[Compiler] Formatting Times New Roman A4 Preview layout (spacings 1.15, body font size 12px)...`,
        `[Compiler] Loaded ${data.pages.length} pages into word preview. Manuscript fully compiled.`
      ]);
      toast.success('Paper draft compiled successfully!');

      // Auto-save draft to history
      await savePaperDraftToHistory(data, []);
    } catch (err: any) {
      clearInterval(interval);
      console.error(err);
      setPaperLogs(prev => [
        ...prev,
        `[Error] Manuscript compilation failed: ${err.message || 'Unknown error'}`
      ]);
      toast.error(err.message || 'Failed to compile paper draft.');
      setStatus('gaps_ready');
    }
  };

  const handleRefine = async () => {
    if (!refinementInput.trim() || !draftData || (!apiKey && selectedModel !== 'llama3.2')) return;

    const requestText = refinementInput.trim();
    setRefinementInput('');
    setIsRefining(true);
    setIsDrawerOpen(true);
    setShowLogs(true); // Open compiler logs when running refinement updates

    const userMessage = { role: 'user' as const, content: requestText, timestamp: new Date() };
    const tempHistory = [...refinementHistory, userMessage];
    setRefinementHistory(tempHistory);

    setPaperLogs(prev => [
      ...prev,
      `[Compiler] Initiating manuscript refinement: "${requestText}"`,
      `[Compiler] Re-compiling sections...`
    ]);

    try {
      const updatedData = await refinePaperDraft(
        apiKey || '',
        draftData,
        requestText,
        selectedModel
      );
      setDraftData(updatedData);
      setPaperLogs(prev => [
        ...prev,
        `[Compiler] Refinement applied successfully.`,
        `[Compiler] Re-rendered ${updatedData.pages.length}-page layout.`
      ]);
      
      const assistantMessage = { role: 'assistant' as const, content: 'Changes applied successfully to the paper draft!', timestamp: new Date() };
      const finalHistory = [...tempHistory, assistantMessage];
      setRefinementHistory(finalHistory);
      toast.success('Manuscript refined successfully!');

      // Auto-save refined draft to history
      await savePaperDraftToHistory(updatedData, finalHistory);
      
      // Close logs dynamically after refinement succeeds
      setTimeout(() => {
        setShowLogs(false);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setPaperLogs(prev => [
        ...prev,
        `[Error] Refinement failed: ${err.message || 'Unknown error'}`
      ]);
      
      const assistantErrorMessage = { role: 'assistant' as const, content: `Error applying changes: ${err.message || 'Unknown error'}`, timestamp: new Date() };
      const errorHistory = [...tempHistory, assistantErrorMessage];
      setRefinementHistory(errorHistory);
      toast.error(err.message || 'Failed to refine draft.');
    } finally {
      setIsRefining(false);
    }
  };

  const handleExportWord = async () => {
    if (!draftData) return;
    setIsExporting(true);
    setPaperLogs(prev => [
      ...prev,
      `[Word Exporter] Packaging manuscript into OpenXML (.docx) structure...`,
      `[Word Exporter] Importing fonts: Times New Roman, Times New Roman Bold...`,
      `[Word Exporter] Structuring headers, footers, margins, and page layouts...`
    ]);

    try {
      const isTwoColumn = hasTwoColumnLayout(venue);
      
      const section1Children: any[] = [];
      const section2Children: any[] = [];

      draftData.pages.forEach((page, pIdx) => {
        // Partition page content: title & abstract go to single-column Section 1,
        // and everything else goes to two-column Section 2 if target venue uses columns.
        if (pIdx > 0 && isTwoColumn) {
          section2Children.push(
            new Paragraph({
              children: [new TextRun({ text: "", break: 1 })]
            })
          );
        } else if (pIdx > 0 && !isTwoColumn) {
          section1Children.push(
            new Paragraph({
              children: [new TextRun({ text: "", break: 1 })]
            })
          );
        }

        page.elements.forEach((el) => {
          const targetArray = (isTwoColumn && pIdx === 0 && (el.type === 'title_block' || el.type === 'abstract'))
            ? section1Children
            : (isTwoColumn ? section2Children : section1Children);

          if (el.type === 'title_block') {
            targetArray.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 200, after: 100 },
                children: [
                  new TextRun({
                    text: el.title || draftData.title,
                    bold: true,
                    size: 32, // 16pt
                    font: "Times New Roman"
                  }),
                ],
              })
            );

            // Add blank author metadata lines
            (el.authors || []).forEach(auth => {
              targetArray.push(
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 100 },
                  children: [
                    new TextRun({
                      text: `${auth.name || '________________'}\n${auth.affiliation || '________________'}\n${auth.email || '________________'}\n`,
                      size: 20, // 10pt
                      font: "Times New Roman"
                    }),
                  ],
                })
              );
            });
          }

          else if (el.type === 'abstract') {
            targetArray.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 240, after: 120 },
                children: [
                  new TextRun({
                    text: "Abstract",
                    bold: true,
                    size: 24, // 12pt
                    font: "Times New Roman"
                  }),
                ],
              }),
              new Paragraph({
                spacing: { after: 300 },
                alignment: AlignmentType.BOTH,
                children: [
                  new TextRun({
                    text: el.text || '',
                    size: 22, // 11pt
                    font: "Times New Roman"
                  }),
                ],
              })
            );
          }

          else if (el.type === 'heading') {
            targetArray.push(
              new Paragraph({
                heading: el.level === 1 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3,
                spacing: { before: 180, after: 90 },
                children: [
                  new TextRun({
                    text: el.text || '',
                    bold: true,
                    size: el.level === 1 ? 26 : 24, // 13pt or 12pt
                    font: "Times New Roman"
                  }),
                ],
              })
            );
          }

          else if (el.type === 'paragraph') {
            targetArray.push(
              new Paragraph({
                spacing: { after: 120 },
                alignment: AlignmentType.BOTH,
                children: [
                  new TextRun({
                    text: (el.text || '').trim(),
                    size: 22, // 11pt
                    font: "Times New Roman"
                  }),
                ],
              })
            );
          }

          else if (el.type === 'table') {
            const tableRows = [
              new TableRow({
                children: (el.headers || []).map(h => new TableCell({
                  children: [new Paragraph({ 
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: h, bold: true, font: "Times New Roman", size: 20 })] 
                  })],
                  borders: {
                    top: { style: BorderStyle.SINGLE, size: 12, color: "000000" },
                    bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
                    left: { style: BorderStyle.NONE },
                    right: { style: BorderStyle.NONE }
                  }
                }))
              }),
              ...(el.rows || []).map((row, rIdx) => new TableRow({
                children: row.map(cell => new TableCell({
                  children: [new Paragraph({ 
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: cell, font: "Times New Roman", size: 20 })] 
                  })],
                  borders: {
                    top: { style: BorderStyle.NONE },
                    bottom: rIdx === (el.rows || []).length - 1 
                      ? { style: BorderStyle.SINGLE, size: 12, color: "000000" } 
                      : { style: BorderStyle.NONE },
                    left: { style: BorderStyle.NONE },
                    right: { style: BorderStyle.NONE }
                  }
                }))
              }))
            ];

            const captionPara = new Paragraph({
              spacing: { before: 150, after: 80 },
              children: [
                new TextRun({
                  text: el.caption || 'Table',
                  italics: true,
                  size: 20,
                  font: "Times New Roman"
                })
              ]
            });

            const docxTable = new Table({
              rows: tableRows,
              width: {
                size: 100,
                type: WidthType.PERCENTAGE
              }
            });

            targetArray.push(captionPara, docxTable);
          }

          else if (el.type === 'figure') {
            targetArray.push(
              new Paragraph({
                spacing: { before: 150, after: 80 },
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `[Figure: ${el.figureType} - ${el.caption}]`,
                    bold: true,
                    size: 22,
                    font: "Times New Roman"
                  })
                ]
              })
            );
          }

          else if (el.type === 'references') {
            targetArray.push(
              new Paragraph({
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 180, after: 90 },
                children: [
                  new TextRun({
                    text: "References",
                    bold: true,
                    size: 26,
                    font: "Times New Roman"
                  }),
                ],
              })
            );

            (el.items || []).forEach(ref => {
              targetArray.push(
                new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({
                      text: ref,
                      size: 20, // 10pt
                      font: "Times New Roman"
                    })
                  ]
                })
              );
            });
          }
        });
      });

      const pageMargins = {
        top: 1440,
        bottom: 1440,
        left: 1440,
        right: 1440,
      };
      const pageSize = {
        width: 11906,
        height: 16838,
      };

      const sections = [];
      if (isTwoColumn) {
        // Section 1: Single column Title & Abstract
        sections.push({
          properties: {
            page: {
              size: pageSize,
              margin: pageMargins,
            }
          },
          children: section1Children,
        });

        // Section 2: Two column Continuous body text
        sections.push({
          properties: {
            type: SectionType.CONTINUOUS,
            column: {
              count: 2,
              space: 720
            }
          },
          children: section2Children,
        });
      } else {
        sections.push({
          properties: {
            page: {
              size: pageSize,
              margin: pageMargins,
            }
          },
          children: [...section1Children, ...section2Children],
        });
      }

      const doc = new Document({
        sections: sections,
      });

      const base64Data = await Packer.toBase64String(doc);
      setPaperLogs(prev => [
        ...prev,
        `[Word Exporter] Compiled docx binary stream.`,
        `[Word Exporter] Document layout contains: ${isTwoColumn ? '2 sections (1-col Title/Abstract + 2-col Body)' : '1 section (Single Column)'}.`,
        `[Word Exporter] Requesting file save dialog from system shell...`
      ]);

      const sanitizedTitle = draftData.title
        .replace(/[^a-zA-Z0-9]/g, '_')
        .substring(0, 40);
      const defaultName = `${sanitizedTitle || 'Draft'}.docx`;
      const savePath = await electronBridge.dialog.saveFile(defaultName);

      if (savePath) {
        setPaperLogs(prev => [...prev, `[Word Exporter] Writing binary file to: ${savePath}...`]);
        const res = await electronBridge.file.write(savePath, base64Data, true);
        if (res.success) {
          setPaperLogs(prev => [...prev, `[Word Exporter] Document saved successfully.`]);
          toast.success('Paper saved to Word file successfully!');
        } else {
          setPaperLogs(prev => [...prev, `[Error] Failed to write file: ${res.error}`]);
          toast.error(`Failed to save: ${res.error}`);
        }
      } else {
        setPaperLogs(prev => [...prev, `[Word Exporter] Save operation cancelled by user.`]);
      }
    } catch (err: any) {
      console.error(err);
      setPaperLogs(prev => [...prev, `[Error] Export failed: ${err.message}`]);
      toast.error(`Export failed: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const renderElement = (el: PaperElement, idx: number) => {
    switch (el.type) {
      case 'title_block':
        return (
          <div key={idx} className="w-full text-center mb-6 select-text font-serif">
            <h2 className="text-lg font-bold font-serif text-black leading-tight mb-4 uppercase tracking-tight">
              {el.title || draftData?.title}
            </h2>
            <div className="flex justify-center gap-6 mb-6 font-serif">
              {(el.authors || []).map((auth, aIdx) => {
                const isPlaceholderName = !auth.name || auth.name.includes('[') || auth.name.includes('Author');
                const isPlaceholderAff = !auth.affiliation || auth.affiliation.includes('[') || auth.affiliation.includes('Affiliation');
                const isPlaceholderEmail = !auth.email || auth.email.includes('[') || auth.email.includes('Email');
                return (
                  <div key={aIdx} className="text-center font-serif flex flex-col items-center">
                    <input 
                      type="text" 
                      defaultValue={isPlaceholderName ? "" : auth.name} 
                      placeholder="[Author Name]" 
                      className="text-center bg-transparent border-b border-dotted border-slate-300 focus:border-slate-800 focus:outline-hidden text-[11px] font-bold font-serif text-black w-28 placeholder:text-slate-400"
                    />
                    <input 
                      type="text" 
                      defaultValue={isPlaceholderAff ? "" : auth.affiliation} 
                      placeholder="[Affiliation]" 
                      className="text-center bg-transparent border-b border-dotted border-slate-200 focus:border-slate-800 focus:outline-hidden text-[10px] font-serif text-slate-800 w-32 mt-0.5 placeholder:text-slate-400"
                    />
                    <input 
                      type="text" 
                      defaultValue={isPlaceholderEmail ? "" : auth.email} 
                      placeholder="[Email Address]" 
                      className="text-center bg-transparent border-b border-dotted border-slate-200 focus:border-slate-800 focus:outline-hidden text-[9px] font-mono text-slate-650 w-36 mt-0.5 placeholder:text-slate-450"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        );
      case 'abstract':
        return (
          <div key={idx} className="w-full px-4 mb-6 font-serif select-text">
            <h3 className="text-[11px] font-bold font-serif text-center uppercase tracking-wider mb-2">
              Abstract
            </h3>
            <p className="text-[11px] font-serif text-justify leading-relaxed italic text-slate-800 px-4 border-l border-r border-slate-300">
              {el.text}
            </p>
          </div>
        );
      case 'heading':
        return (
          <h3 
            key={idx} 
            className={`font-serif font-bold text-black border-b border-black/20 pb-0.5 mt-5 mb-2.5 ${
              el.level === 1 ? 'text-[12px] uppercase tracking-wide' : 'text-[11px]'
            }`}
          >
            {el.text}
          </h3>
        );
      case 'paragraph':
        return (
          <p 
            key={idx} 
            className="text-[12px] font-serif text-justify text-slate-900 leading-[1.15] mb-3 indent-4 font-normal"
            style={{ lineHeight: '1.15' }}
          >
            {el.text}
          </p>
        );
      case 'table':
        return <BooktabsTable key={idx} element={el} />;
      case 'figure':
        return <AcademicFigure key={idx} element={el} />;
      case 'references':
        return (
          <div key={idx} className="mt-5 font-serif">
            <h3 className="text-[11px] font-bold font-serif text-black uppercase border-b border-black/20 pb-0.5 mb-2">
              References
            </h3>
            <div className="space-y-1.5">
              {(el.items || []).map((ref, rIdx) => (
                <p key={rIdx} className="text-[9.5px] font-serif text-justify text-slate-800 leading-tight pl-4 -indent-4">
                  {ref}
                </p>
              ))}
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const venueOptions = [
    "Nature / Nature family journals",
    "IEEE journals/conferences",
    "ACM journals/conferences",
    "Elsevier journals",
    "Springer journals",
    "NeurIPS / ICML / ICLR",
    "CVPR / ICCV / ECCV",
    "arXiv preprint only",
    "Thesis/Dissertation",
    "Other (specify below)"
  ];

  const hasTwoColumnLayout = (layoutVal: string) => {
    return layoutVal === 'two-column' || [
      'IEEE journals/conferences', 
      'ACM journals/conferences', 
      'NeurIPS / ICML / ICLR', 
      'CVPR / ICCV / ECCV'
    ].includes(venue);
  };

  return (
    <div className="flex h-full w-full bg-background overflow-hidden animate-in fade-in duration-300">
      
      {/* Left panel: Inputs, Novelty gaps, and draft trigger */}
      <div className="w-[38%] border-r border-border h-full flex flex-col shrink-0 select-none">
        <ScrollArea className="flex-1 w-full h-full">
          <div className="p-6 space-y-6">
            <div className="flex items-center gap-3 shrink-0">
              <div className="p-2 bg-blue-600/10 text-blue-500 rounded-xl">
                <BookOpen size={22} />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground">Idea to Paper</h1>
                <p className="text-xs text-muted-foreground font-medium">Verify novelty gaps & draft Word papers.</p>
              </div>
            </div>

            {/* Input Card */}
            <Card className="border border-border bg-card shadow-xs rounded-xl overflow-hidden shrink-0">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Sparkles size={14} className="text-blue-500" />
                  1. Tell me your concept
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 pt-0 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="concept-input" className="text-xs font-semibold text-foreground/80">Draft Idea / Abstract Concept</Label>
                  <Textarea
                    id="concept-input"
                    placeholder="E.g., 'A neural network architecture that combines CNN features with Graph Neural Networks to predict protein folding changes...'"
                    value={concept}
                    onChange={(e) => setConcept(e.target.value)}
                    className="min-h-[90px] text-xs leading-relaxed bg-background border-border"
                    disabled={status === 'analyzing_gaps' || status === 'drafting'}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground/80">Target Publication Venue</Label>
                  <Select value={venue} onValueChange={(val) => setVenue(val || '')} disabled={status === 'analyzing_gaps' || status === 'drafting'}>
                    <SelectTrigger className="w-full bg-background border-border text-xs h-11 rounded-lg">
                      <SelectValue placeholder="Select venue" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border border-border rounded-xl">
                      {venueOptions.map((v) => (
                        <SelectItem key={v} value={v} className="cursor-pointer text-xs">{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  onClick={handleFindGaps}
                  disabled={status === 'analyzing_gaps' || status === 'drafting' || !concept.trim()}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white cursor-pointer h-11 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                >
                  {status === 'analyzing_gaps' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      Analyzing Novelty Gaps...
                    </>
                  ) : (
                    <>
                      Find Literature Gaps
                      <ArrowRight size={14} />
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Novelty gaps analysis Card */}
            {(status === 'gaps_ready' || status === 'drafting' || status === 'draft_ready') && noveltyData && (
              <Card className="border border-border bg-card shadow-xs rounded-xl overflow-hidden animate-in zoom-in-95 duration-200">
                <CardHeader className="p-5 pb-3 border-b border-border/40 bg-muted/10">
                  <CardTitle className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <TrendingUp size={14} className="text-emerald-500" />
                    2. Gaps & Value Proposition
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 space-y-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Identified Literature Gaps:</span>
                    <div className="space-y-2">
                      {noveltyData.identified_gaps.map((gap, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs font-medium text-foreground/90 leading-relaxed bg-muted/20 p-2.5 rounded-lg border border-border/40">
                          <div className="p-0.5 bg-emerald-500/10 text-emerald-500 rounded mt-0.5 shrink-0">
                            <CheckCircle2 size={13} />
                          </div>
                          <span>{gap}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Suggested Novelty Angle:</span>
                    <p className="text-xs text-muted-foreground leading-relaxed font-medium bg-muted/20 p-3 rounded-lg border border-border/40 select-all">
                      {noveltyData.novelty_angle}
                    </p>
                  </div>

                  <Button
                    onClick={handleDraftPaper}
                    disabled={status === 'drafting'}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer h-11 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow-xs transition-colors mt-2"
                  >
                    {status === 'drafting' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        Drafting Full Paper...
                      </>
                    ) : (
                      <>
                        Draft Full Word Paper
                        <FileText size={14} />
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Right panel wrapper holding chat refiner and paper viewer */}
      <div className="flex-1 h-full bg-muted/20 flex flex-row overflow-hidden relative">
        
        {/* Sliding Refinement Chat Drawer (Attached to Left of Document Viewer) */}
        <div className={`h-full border-r border-border bg-card flex flex-col shrink-0 transition-all duration-300 relative z-10 ${
          isDrawerOpen ? 'w-[320px] opacity-100' : 'w-0 opacity-0 overflow-hidden'
        }`}>
          <div className="h-14 border-b border-border px-4 flex items-center justify-between shrink-0 select-none bg-muted/5">
            <div className="flex items-center gap-2">
              <MessageSquare size={15} className="text-blue-500" />
              <span className="text-xs font-bold text-foreground">Manuscript Refiner</span>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setIsDrawerOpen(false)} className="h-8 w-8 text-muted-foreground rounded-lg">
              <X size={14} />
            </Button>
          </div>
          
          <ScrollArea ref={chatContainerRef} className="flex-1 p-4 bg-muted/5">
            <div className="space-y-4">
              {refinementHistory.length === 0 ? (
                <div className="text-center py-8 px-4 text-muted-foreground text-xs font-medium space-y-2 select-none">
                  <Sparkles size={28} className="mx-auto text-blue-500/50 animate-pulse" />
                  <p>Ask for paper edits here.</p>
                  <p className="text-[10px] text-muted-foreground/60 leading-normal">
                    Example: "Change the flowchart on page 2 to use red boxes" or "Shorten section 4".
                  </p>
                </div>
              ) : (
                refinementHistory.map((chat, idx) => (
                  <div key={idx} className={`flex flex-col ${chat.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <span className="text-[9px] text-muted-foreground font-semibold mb-1 uppercase tracking-wider select-none">
                      {chat.role === 'user' ? 'You' : 'Gemini'}
                    </span>
                    <div className={`text-xs p-3 rounded-xl max-w-[90%] leading-relaxed ${
                      chat.role === 'user' 
                        ? 'bg-blue-600 text-white rounded-tr-none' 
                        : 'bg-muted border border-border text-foreground rounded-tl-none'
                    }`}>
                      {chat.content}
                    </div>
                  </div>
                ))
              )}
              
              {isRefining && (
                <div className="flex flex-col items-start animate-pulse">
                  <span className="text-[9px] text-muted-foreground font-semibold mb-1 uppercase tracking-wider select-none">Gemini</span>
                  <div className="bg-muted border border-border text-foreground p-3 rounded-xl rounded-tl-none flex items-center gap-2 text-xs">
                    <Loader2 size={13} className="animate-spin text-blue-500" />
                    Refining manuscript...
                  </div>
                </div>
              )}

            </div>
          </ScrollArea>
        </div>

        {/* Word Document Viewer Panel */}
        <div className="flex-1 h-full flex flex-col overflow-hidden relative">
          
          {/* Document Actions Bar */}
          <div className="h-14 border-b border-border bg-card px-6 flex items-center justify-between shrink-0 select-none">
            <span className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Award size={15} className="text-blue-500" />
              Word Document Preview (.docx layout)
            </span>

            {status === 'draft_ready' && draftData && (
              <div className="flex items-center gap-4">
                {/* Zoom Controls */}
                <div className="flex items-center gap-1.5 border border-border rounded-lg p-0.5 bg-muted/20">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setZoom(prev => Math.max(50, prev - 10))}
                    disabled={zoom <= 50}
                    className="h-7 w-7 text-muted-foreground hover:text-foreground rounded-md cursor-pointer"
                  >
                    <ZoomOut size={13} />
                  </Button>
                  <button
                    onClick={() => setZoom(100)}
                    title="Reset to 100%"
                    className="text-[10px] font-mono font-bold px-1.5 py-0.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded select-none cursor-pointer"
                  >
                    {zoom}%
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setZoom(prev => Math.min(150, prev + 10))}
                    disabled={zoom >= 150}
                    className="h-7 w-7 text-muted-foreground hover:text-foreground rounded-md cursor-pointer"
                  >
                    <ZoomIn size={13} />
                  </Button>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsDrawerOpen(!isDrawerOpen)}
                  className="h-9 text-xs font-semibold rounded-lg flex items-center gap-1.5 px-3"
                >
                  <MessageSquare size={13} />
                  Refine Paper
                </Button>
                <Button
                  size="sm"
                  onClick={handleExportWord}
                  disabled={isExporting}
                  className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer h-9 text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors px-4"
                >
                  {isExporting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download size={13} />
                  )}
                  Export to Word (.docx)
                </Button>
              </div>
            )}
          </div>

          {/* Paper Sheet Preview Area (Separated into A4 sheets) */}
          <ScrollArea className="flex-1 h-0 min-h-0 w-full bg-slate-100/60 dark:bg-slate-950/40 p-6 md:p-10">
            <div className="max-w-[820px] mx-auto pb-12 flex flex-col items-center gap-8 relative">
              {isRefining && (
                <div className="absolute inset-0 bg-white/50 dark:bg-slate-950/50 backdrop-blur-xs flex flex-col items-center justify-center z-30 rounded-sm">
                  <div className="bg-card border border-border p-6 rounded-xl shadow-lg flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                    <p className="text-xs font-bold text-foreground">Re-compiling layout elements...</p>
                  </div>
                </div>
              )}

              {status === 'idle' && (
                <div className="flex flex-col items-center justify-center py-20 text-center select-none text-muted-foreground space-y-3">
                  <FileText size={48} strokeWidth={1} className="text-muted-foreground/50 animate-bounce" />
                  <p className="text-xs font-semibold">Enter your paper concept and click "Find Literature Gaps" to start.</p>
                </div>
              )}

              {status === 'analyzing_gaps' && (
                <div className="flex flex-col items-center justify-center py-24 text-center select-none text-muted-foreground space-y-4">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                  <p className="text-xs font-semibold">Analyzing target publication standard and searching novelty gaps...</p>
                </div>
              )}

              {status === 'gaps_ready' && (
                <div className="flex flex-col items-center justify-center py-24 text-center select-none text-muted-foreground space-y-3">
                  <Layers size={40} className="text-blue-500/50" />
                  <p className="text-xs font-bold text-foreground/85">Gaps Analysed successfully.</p>
                  <p className="text-[11px] max-w-sm leading-normal font-semibold">Please click "Draft Full Word Paper" in the left panel to compile the complete manuscript.</p>
                </div>
              )}

              {status === 'drafting' && (
                <div className="flex flex-col items-center justify-center py-24 text-center select-none text-muted-foreground space-y-4">
                  <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                  <p className="text-xs font-semibold">Generating full-length publication draft in academic style...</p>
                </div>
              )}

              {/* Rendered A4 Pages */}
              {status === 'draft_ready' && draftData && (
                <div 
                  className="flex flex-col items-center gap-8 w-full select-text transition-all duration-200 origin-top"
                  style={{ zoom: zoom / 100 }}
                >
                  {draftData.pages.map((page) => {
                    const { fullWidth, leftCol, rightCol } = getPageColumnElements(page.elements, page.layout);
                    const isTwoColumn = hasTwoColumnLayout(page.layout);
                    
                    return (
                      <div 
                        key={page.pageNumber} 
                        className="w-[794px] h-[1123px] bg-white text-black shadow-lg p-[50px] pb-[55px] relative flex flex-col justify-between select-text border border-slate-200 shrink-0 font-serif"
                      >
                        <div className="flex-1 flex flex-col h-full overflow-hidden">
                          {/* Page Header */}
                          <div className="w-full flex justify-between border-b border-slate-200 pb-1 mb-5 text-[9px] font-serif text-slate-400 select-none">
                            <span className="font-serif italic">{venue}</span>
                            <span className="font-serif">Page {page.pageNumber} of {draftData.pages.length}</span>
                          </div>

                          {/* Full width elements (Title, Abstract) */}
                          {fullWidth.length > 0 && (
                            <div className="w-full">
                              {fullWidth.map((el, idx) => renderElement(el, idx))}
                            </div>
                          )}

                          {/* Column layout elements */}
                          {isTwoColumn ? (
                            <div className="grid grid-cols-2 gap-x-6 gap-y-1 flex-1 overflow-hidden">
                              <div className="flex flex-col">
                                {leftCol.map((el, idx) => renderElement(el, idx))}
                              </div>
                              <div className="flex flex-col">
                                {rightCol.map((el, idx) => renderElement(el, idx))}
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col flex-1 overflow-hidden">
                              {[...leftCol, ...rightCol].map((el, idx) => renderElement(el, idx))}
                            </div>
                          )}
                        </div>

                        {/* Page Footer */}
                        <div className="w-full text-center text-[10px] font-serif text-slate-500 pt-3 mt-auto border-t border-slate-100 select-none">
                          {page.pageNumber}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>
          </ScrollArea>

          {/* Refinement Chat Input Bar (Attached to bottom of Word Viewer) */}
          {status === 'draft_ready' && draftData && (
            <div className="h-16 border-t border-border bg-card px-6 flex items-center gap-3 shrink-0 select-none">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Ask Gemini to edit this draft (e.g., 'Change architecture to show gate', 'Add comparison row')..."
                  value={refinementInput}
                  onChange={(e) => setRefinementInput(e.target.value)}
                  onClick={() => setIsDrawerOpen(true)} // Slide out drawer when user clicks input field
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleRefine();
                    }
                  }}
                  className="w-full bg-muted/50 border border-border rounded-lg pl-3 pr-10 py-2.5 text-xs text-foreground placeholder-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  disabled={isRefining}
                />
                <button 
                  onClick={handleRefine}
                  disabled={isRefining || !refinementInput.trim()}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-blue-500 disabled:text-muted-foreground/30 cursor-pointer"
                >
                  <Send size={14} />
                </button>
              </div>
              <Button 
                variant="outline" 
                size="icon" 
                onClick={() => setIsDrawerOpen(!isDrawerOpen)}
                className={`h-10 w-10 rounded-lg shrink-0 ${isDrawerOpen ? 'bg-blue-600/10 text-blue-500 border-blue-500/20' : 'text-muted-foreground'}`}
              >
                <MessageSquare size={16} />
              </Button>
            </div>
          )}

          {/* Compiler Terminal Log at the bottom */}
          {status !== 'idle' && showLogs && (
            <div className="h-60 border-t border-zinc-800 bg-[#09090b] flex flex-col font-mono text-xs text-zinc-300 shrink-0 relative z-20">
              <div className="h-9 bg-[#18181b] border-b border-zinc-800 px-4 flex items-center gap-2 select-none justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-mono text-zinc-400 font-bold uppercase tracking-wider">Paper Compiler Logs</span>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setPaperLogs([])} 
                    className="text-[10px] text-zinc-500 hover:text-zinc-300 font-mono cursor-pointer border-none bg-transparent"
                  >
                    Clear
                  </button>
                  <button 
                    onClick={() => setShowLogs(false)} 
                    className="text-[10px] text-zinc-500 hover:text-zinc-300 font-mono cursor-pointer border-none bg-transparent flex items-center gap-0.5"
                  >
                    Hide
                    <ChevronDown size={11} />
                  </button>
                </div>
              </div>
              <ScrollArea ref={logContainerRef} className="flex-1 p-4 bg-[#09090b]">
                <div className="space-y-1.5 font-mono">
                  {paperLogs.length === 0 ? (
                    <div className="text-zinc-500 font-mono text-xs italic">Waiting for compiler events...</div>
                  ) : (
                    paperLogs.map((log, idx) => (
                      <div key={idx} className="flex gap-2.5 font-mono leading-relaxed text-[11.5px]">
                        <span className="text-zinc-500 select-none font-mono">
                          [{new Date().toLocaleTimeString([], { hour12: false })}]
                        </span>
                        <span className={`font-mono ${
                          log?.startsWith('[Error]') 
                            ? 'text-red-400 font-semibold' 
                            : log?.startsWith('[Word Exporter]')
                            ? 'text-blue-450'
                            : 'text-zinc-300'
                        }`}>
                          {log}
                        </span>
                      </div>
                    ))
                  )}

                </div>
              </ScrollArea>
            </div>
          )}

          {/* Compiler Terminal Mini-toggle if logs are hidden */}
          {status !== 'idle' && !showLogs && (
            <div className="h-6 border-t border-zinc-800 bg-[#18181b] flex items-center justify-between px-4 text-zinc-400 select-none shrink-0 z-20">
              <span className="text-[8px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Compiler Status: Ready
              </span>
              <button 
                onClick={() => setShowLogs(true)} 
                className="text-[8px] font-mono hover:text-zinc-200 flex items-center gap-0.5"
              >
                Show compiler logs
                <ChevronUp size={10} />
              </button>
            </div>
          )}

        </div>
      </div>

    </div>
  );
}
