"use client";

import React, { useState, useEffect } from 'react';
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Sparkles, Save, Info, Settings2, Sliders, Cpu } from 'lucide-react';
import { toast } from 'sonner';

export default function PreferencesPage() {
  const store = useStore();

  // Local state initialized from store
  const [useProfile, setUseProfile] = useState(false);
  const [venue, setVenue] = useState('arXiv preprint only');
  const [columnFormat, setColumnFormat] = useState('Single column (full width)');
  const [colorMode, setColorMode] = useState('Full color (RGB)');
  const [dpi, setDpi] = useState('300 DPI (standard print)');
  const [dataSource, setDataSource] = useState('No — use realistic placeholder/example data');
  const [stylePrefs, setStylePrefs] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  // Sync state when store is hydrated
  useEffect(() => {
    if (store.isHydrated) {
      setUseProfile(store.usePreferencesProfile);
      setVenue(store.prefPublicationVenue);
      setColumnFormat(store.prefColumnFormat);
      setColorMode(store.prefColorMode);
      setDpi(store.prefDpi);
      setDataSource(store.prefDataSource);
      setStylePrefs(store.prefStylePreference || []);
      setNotes(store.prefAdditionalNotes || '');
    }
  }, [store.isHydrated, store.usePreferencesProfile, store.prefPublicationVenue, store.prefColumnFormat, store.prefColorMode, store.prefDpi, store.prefDataSource, store.prefStylePreference, store.prefAdditionalNotes]);

  const handleStyleChange = (opt: string, checked: boolean) => {
    if (checked) {
      setStylePrefs((prev) => [...prev, opt]);
    } else {
      setStylePrefs((prev) => prev.filter((o) => o !== opt));
    }
  };

  const handleSave = async () => {
    try {
      await store.updatePreferencesProfile({
        usePreferencesProfile: useProfile,
        prefPublicationVenue: venue,
        prefColumnFormat: columnFormat,
        prefColorMode: colorMode,
        prefDpi: dpi,
        prefDataSource: dataSource,
        prefStylePreference: stylePrefs,
        prefAdditionalNotes: notes,
      });
      toast.success('Preferences profile saved successfully!');
    } catch (err) {
      toast.error('Failed to save preferences.');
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

  const columnOptions = [
    "Single column (full width)",
    "Double column (half width)",
    "Double column (full width/spanning)",
    "Unsure — optimize for readability"
  ];

  const colorOptions = [
    "Full color (RGB)",
    "Grayscale (print-safe)",
    "Black and white only",
    "Color with print-safe grayscale fallback"
  ];

  const dpiOptions = [
    "150 DPI (screen/draft)",
    "300 DPI (standard print)",
    "600 DPI (high quality print)",
    "1200 DPI (ultra-high, vector preferred)"
  ];

  const dataOptions = [
    "Yes — I'll provide exact values in notes",
    "No — use realistic placeholder/example data",
    "Semi-real — I'll describe the approximate pattern"
  ];

  const styleOptions = [
    "Clean/minimal (academic standard)",
    "Use seaborn whitegrid style",
    "Use Nature-style (no top/right spines)",
    "Custom color palette",
    "Add subtle grid lines",
    "Bold/thick lines for clarity",
    "Include confidence intervals/error bars"
  ];

  if (!store.isHydrated) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-sm text-muted-foreground flex items-center gap-2">
          <Info size={16} className="animate-pulse text-blue-500" />
          Loading preferences...
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 max-w-4xl mx-auto min-h-full flex flex-col pb-16 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-border shrink-0 select-none">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 bg-blue-600/10 text-blue-500 rounded-xl shadow-xs">
            <Sliders size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground tracking-tight">My Preferences</h1>
            <p className="text-xs text-muted-foreground mt-0.5 font-medium">Pre-configure your publication standards to bypass clarification dialogs.</p>
          </div>
        </div>
        
        <Button 
          onClick={handleSave}
          className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer px-5 h-12 text-sm font-bold rounded-lg shadow-xs flex items-center gap-2 transition-all hover:scale-[1.02]"
        >
          <Save size={16} />
          Save Changes
        </Button>
      </div>

      {/* Switch Activation Card */}
      <Card className="border border-blue-500/25 bg-blue-500/5 shadow-sm rounded-xl overflow-hidden p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1 pr-6">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
              <Sparkles size={18} className="fill-current animate-pulse" />
              <span className="text-sm font-bold block">Enable Preferences Profile</span>
            </div>
            <span className="text-xs text-muted-foreground leading-normal block font-medium">
              If enabled, Snooze will skip asking clarifying questions for every new figure prompt and instead immediately generate your illustration using the preferences saved below.
            </span>
          </div>
          <Switch
            checked={useProfile}
            onCheckedChange={setUseProfile}
            className="cursor-pointer"
          />
        </div>
      </Card>

      {/* Model Selection Card */}
      <Card className="border border-border bg-card shadow-sm rounded-xl overflow-hidden p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-405">
              <Cpu size={18} className="text-indigo-500" />
              <span className="text-sm font-bold block">Active AI Model Configuration</span>
            </div>
            <span className="text-xs text-muted-foreground leading-normal block font-medium">
              Choose the default model to process visualizations, novelty analyses, and drafting.
            </span>
          </div>
          <Select 
            value={store.selectedModel} 
            onValueChange={async (val) => {
              if (val) {
                await store.setSelectedModel(val);
                if (val === 'llama3.2') {
                  toast.success('Active model set to Llama 3.2 (3B) Local');
                } else {
                  toast.success(`Active model set to ${val}`);
                }
              }
            }}
          >
            <SelectTrigger className="w-full md:w-[260px] bg-background border-border text-foreground text-xs h-12 rounded-lg">
              <SelectValue placeholder="Select active model" />
            </SelectTrigger>
            <SelectContent className="bg-popover border border-border rounded-xl">
              <SelectItem value="gemini-2.5-flash" className="cursor-pointer text-xs">Gemini 2.5 Flash (Cloud)</SelectItem>
              <SelectItem value="llama3.2" className="cursor-pointer text-xs">Llama 3.2 (3B) (Local)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Main Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Publication Standards */}
        <Card className="border border-border bg-card shadow-sm rounded-xl overflow-hidden p-6 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="border-b border-border pb-3 flex items-center gap-2">
              <Settings2 size={18} className="text-blue-500" />
              <h3 className="text-sm font-bold text-foreground">Publication Format</h3>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">Target Venue</Label>
                <Select value={venue} onValueChange={(val) => setVenue(val || '')}>
                  <SelectTrigger className="w-full bg-background border-border text-foreground text-xs h-12 rounded-lg">
                    <SelectValue placeholder="Select publication venue" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border rounded-xl">
                    {venueOptions.map((v) => (
                      <SelectItem key={v} value={v} className="cursor-pointer text-xs">{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">Column Layout</Label>
                <Select value={columnFormat} onValueChange={(val) => setColumnFormat(val || '')}>
                  <SelectTrigger className="w-full bg-background border-border text-foreground text-xs h-12 rounded-lg">
                    <SelectValue placeholder="Select column layout" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border rounded-xl">
                    {columnOptions.map((c) => (
                      <SelectItem key={c} value={c} className="cursor-pointer text-xs">{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </Card>

        {/* Visual Standards */}
        <Card className="border border-border bg-card shadow-sm rounded-xl overflow-hidden p-6 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="border-b border-border pb-3 flex items-center gap-2">
              <Settings2 size={18} className="text-blue-500" />
              <h3 className="text-sm font-bold text-foreground">Visual Presets</h3>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">Color Mode</Label>
                <Select value={colorMode} onValueChange={(val) => setColorMode(val || '')}>
                  <SelectTrigger className="w-full bg-background border-border text-foreground text-xs h-12 rounded-lg">
                    <SelectValue placeholder="Select color mode" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border rounded-xl">
                    {colorOptions.map((col) => (
                      <SelectItem key={col} value={col} className="cursor-pointer text-xs">{col}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">Target Resolution</Label>
                <Select value={dpi} onValueChange={(val) => setDpi(val || '')}>
                  <SelectTrigger className="w-full bg-background border-border text-foreground text-xs h-12 rounded-lg">
                    <SelectValue placeholder="Select target DPI" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border rounded-xl">
                    {dpiOptions.map((d) => (
                      <SelectItem key={d} value={d} className="cursor-pointer text-xs">{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </Card>

        {/* Data Source Preference */}
        <Card className="border border-border bg-card shadow-sm rounded-xl overflow-hidden p-6 md:col-span-2">
          <div className="space-y-6">
            <div className="border-b border-border pb-3 flex items-center gap-2">
              <Settings2 size={18} className="text-blue-500" />
              <h3 className="text-sm font-bold text-foreground">Data Simulation</h3>
            </div>
            
            <div className="space-y-2">
              <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">Default Data Behavior</Label>
              <RadioGroup value={dataSource} onValueChange={setDataSource} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {dataOptions.map((opt) => (
                  <div
                    key={opt}
                    onClick={() => setDataSource(opt)}
                    className={`flex items-center space-x-2.5 border rounded-lg p-3.5 transition-colors bg-card cursor-pointer ${
                      dataSource === opt 
                        ? 'border-blue-500 bg-blue-500/10' 
                        : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <RadioGroupItem value={opt} id={`pref-data-${opt}`} className="text-blue-600" />
                    <Label htmlFor={`pref-data-${opt}`} className="cursor-pointer text-xs text-foreground font-semibold leading-normal flex-1">
                      {opt.split(' — ')[0]}
                      <span className="text-[10px] text-muted-foreground font-medium block mt-0.5">{opt.split(' — ')[1]}</span>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>
          </div>
        </Card>

        {/* Style Preferences (Checkboxes) */}
        <Card className="border border-border bg-card shadow-sm rounded-xl overflow-hidden p-6 md:col-span-2">
          <div className="space-y-6">
            <div className="border-b border-border pb-3 flex items-center gap-2">
              <Settings2 size={18} className="text-blue-500" />
              <h3 className="text-sm font-bold text-foreground">Design Preferences</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {styleOptions.map((opt) => {
                const isChecked = stylePrefs.includes(opt);
                return (
                  <div
                    key={opt}
                    onClick={() => handleStyleChange(opt, !isChecked)}
                    className={`flex items-center space-x-3 border rounded-lg p-3 bg-card transition-colors cursor-pointer ${
                      isChecked 
                        ? 'border-blue-500 bg-blue-500/10' 
                        : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <Checkbox
                      id={`pref-style-${opt}`}
                      checked={isChecked}
                      onCheckedChange={(checked) => handleStyleChange(opt, checked === true)}
                      className="text-blue-600"
                    />
                    <Label htmlFor={`pref-style-${opt}`} className="cursor-pointer text-xs text-foreground font-semibold leading-normal flex-1">
                      {opt}
                    </Label>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Additional Custom Instructions / Context */}
        <Card className="border border-border bg-card shadow-sm rounded-xl overflow-hidden p-6 md:col-span-2">
          <div className="space-y-6">
            <div className="border-b border-border pb-3 flex items-center gap-2">
              <Settings2 size={18} className="text-blue-500" />
              <h3 className="text-sm font-bold text-foreground">Custom Generation Rules</h3>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="pref-notes" className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-1">Additional Notes / Constant Settings</Label>
              <Textarea
                id="pref-notes"
                placeholder="E.g., 'X-axis should always show epochs from 1-100. Always include ResNet vs MobileNet comparison line. Use Roboto font if possible...'"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="bg-background border-border text-foreground text-xs min-h-[100px] leading-relaxed"
              />
              <span className="text-[10px] text-muted-foreground block font-medium leading-normal mt-1">
                These rules will be appended to every figure generation prompt you submit.
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Save Button Footer */}
      <div className="flex items-center justify-end pt-4 border-t border-border shrink-0 select-none">
        <Button 
          onClick={handleSave}
          className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer px-8 h-12 text-sm font-bold rounded-lg shadow-xs flex items-center gap-2 transition-all hover:scale-[1.02]"
        >
          <Save size={16} />
          Save Preferences Profile
        </Button>
      </div>

    </div>
  );
}
