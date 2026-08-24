"use client";

import React, { useState, useEffect } from 'react';
import { useStore } from "@/lib/store";
import { electronBridge } from "@/lib/electron-bridge";
import { askGemini } from "@/lib/gemini";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Settings, 
  KeyRound, 
  Cpu, 
  FolderOpen, 
  Info, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  FileCode2,
  Trash2,
  Check,
  Package,
  ShieldAlert,
  BrainCircuit,
  RefreshCw,
  FileImage,
  Moon
} from 'lucide-react';
import { toast } from 'sonner';

const RECOMMENDED_LIBS = [
  { name: 'matplotlib', desc: 'Core plotting framework for publication-quality 2D/3D graphics.' },
  { name: 'numpy', desc: 'Fundamental package for scientific computing and multi-dimensional arrays.' },
  { name: 'pandas', desc: 'Data structures and analysis tools for tabular data manipulation.' },
  { name: 'seaborn', desc: 'Statistical data visualization library built on top of matplotlib.' },
  { name: 'scipy', desc: 'Algorithms for optimization, integration, and scientific stats.' },
  { name: 'scikit-learn', desc: 'Machine learning tools for predictive data analysis.' },
  { name: 'networkx', desc: 'Creation, manipulation, and study of complex networks.' },
  { name: 'pillow', desc: 'Python Imaging Library for opening and manipulating images.' }
];

export default function SettingsPage() {
  // Store values
  const apiKey = useStore((state) => state.apiKey);
  const selectedModel = useStore((state) => state.selectedModel);
  const pythonCommand = useStore((state) => state.pythonCommand);
  const pythonVersion = useStore((state) => state.pythonVersion);
  const isPythonChecking = useStore((state) => state.isPythonChecking);
  
  const defaultDpi = useStore((state) => state.defaultDpi);
  const defaultFormat = useStore((state) => state.defaultFormat);
  const defaultSavePath = useStore((state) => state.defaultSavePath);
  const autoSaveToGallery = useStore((state) => state.autoSaveToGallery);
  const keepTempFiles = useStore((state) => state.keepTempFiles);
  const defaultTheme = useStore((state) => state.defaultTheme);

  // Store actions
  const setApiKey = useStore((state) => state.setApiKey);
  const setSelectedModel = useStore((state) => state.setSelectedModel);
  const checkPython = useStore((state) => state.checkPython);
  const updateSettings = useStore((state) => state.updateSettings);
  const resetAll = useStore((state) => state.resetAll);

  // States
  const [newKey, setNewKey] = useState('');
  const [isUpdatingKey, setIsUpdatingKey] = useState(false);
  const [isInstallingDeps, setIsInstallingDeps] = useState(false);
  const [installProgress, setInstallProgress] = useState('');
  const [appVersion, setAppVersion] = useState('1.0.0');

  useEffect(() => {
    const fetchVersion = async () => {
      const v = await electronBridge.app.getVersion();
      setAppVersion(v);
    };
    fetchVersion();
  }, []);

  // Update API Key handler
  const handleUpdateKey = async () => {
    if (!newKey.trim()) return;
    setIsUpdatingKey(true);
    try {
      // Test key validation
      const test = await askGemini(
        newKey.trim(),
        "You are a test connection assistant. Output only 'OK' if you receive this message.",
        "Test connection",
        "gemini-2.5-flash"
      );
      
      if (test.trim().length > 0) {
        await setApiKey(newKey.trim());
        setNewKey('');
        toast.success('Gemini API key updated successfully!');
      } else {
        throw new Error('No response from API');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to validate new API key. Please check the key and try again.');
    } finally {
      setIsUpdatingKey(false);
    }
  };

  // Python redetection
  const handleRedetectPython = async () => {
    const res = await checkPython();
    if (res.available) {
      toast.success(`Python detected: ${res.version}`);
    } else {
      toast.error('Python not found on system path.');
    }
  };

  // Bulk Install recommended packages
  const handleInstallDeps = async () => {
    const libs = ['matplotlib', 'numpy', 'scipy', 'pandas', 'seaborn', 'scikit-learn', 'networkx', 'pillow'];
    setIsInstallingDeps(true);
    setInstallProgress('Checking environment...');
    
    try {
      for (const lib of libs) {
        setInstallProgress(`Installing ${lib}...`);
        await electronBridge.python.installDeps([lib]);
      }
      toast.success('All recommended scientific packages successfully installed!');
    } catch (err) {
      toast.error('Failed to install packages. Make sure pip is set up on your machine.');
    } finally {
      setIsInstallingDeps(false);
      setInstallProgress('');
    }
  };

  // Browse folder dialog trigger
  const handleBrowseFolder = async () => {
    try {
      const folder = await electronBridge.dialog.openFolder();
      if (folder) {
        await updateSettings({ defaultSavePath: folder });
        toast.success(`Default save folder updated to ${folder}`);
      }
    } catch (err) {
      toast.error('Failed to open directory browser.');
    }
  };

  // Clear Sandbox temp files
  const handleClearTemp = async () => {
    if (confirm('Clear all temporary script files and generated figures in the sandbox?')) {
      const res = await electronBridge.python.clearTemp();
      if (res.success) {
        toast.success('Sandbox temp files cleaned successfully.');
      } else {
        toast.error('Failed to clear temp folder.');
      }
    }
  };

  // Reset App settings completely
  const handleHardReset = async () => {
    if (confirm('CAUTION: This will delete all configuration settings, API keys, saved history, and gallery figures. This cannot be undone. Are you sure?')) {
      await resetAll();
      toast.success('All settings and database files reset.');
      window.location.reload();
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-4xl mx-auto min-h-full flex flex-col pb-16">
      
      {/* Page Header */}
      <div className="flex items-center gap-3.5 shrink-0 select-none pb-3 border-b border-border">
        <div className="p-2.5 bg-blue-600/10 text-blue-500 rounded-xl shadow-xs">
          <Settings size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-foreground tracking-tight">Settings</h1>
          <p className="text-xs text-muted-foreground mt-0.5 font-medium">Configure credentials, local execution, and rendering presets.</p>
        </div>
      </div>

      {/* Tab Panels */}
      <Tabs defaultValue="api" className="flex flex-col space-y-6">
        {/* Tab Selection */}
        <TabsList className="bg-muted rounded-xl p-1 border border-border self-start shrink-0 select-none flex gap-1">
          <TabsTrigger value="api" className="text-xs px-5 py-2 cursor-pointer rounded-lg font-semibold transition-all">API Config</TabsTrigger>
          <TabsTrigger value="python" className="text-xs px-5 py-2 cursor-pointer rounded-lg font-semibold transition-all">Python Sandbox</TabsTrigger>
          <TabsTrigger value="output" className="text-xs px-5 py-2 cursor-pointer rounded-lg font-semibold transition-all">Outputs & Save</TabsTrigger>
          <TabsTrigger value="about" className="text-xs px-5 py-2 cursor-pointer rounded-lg font-semibold transition-all">About</TabsTrigger>
        </TabsList>

        <div className="mt-4">
          
          {/* API Tab Content */}
          <TabsContent value="api" className="m-0 focus-visible:outline-none">
            <Card className="border border-border bg-card shadow-sm rounded-xl overflow-hidden p-6 md:p-8">
              <CardHeader className="p-0 pb-6 border-b border-border space-y-2">
                <div className="flex items-center gap-2 text-foreground">
                  <KeyRound size={22} className="text-blue-500" />
                  <CardTitle className="text-lg font-bold">Gemini API Configuration</CardTitle>
                </div>
                <CardDescription className="text-xs text-muted-foreground font-medium leading-normal">
                  Manage the API key used to process your figure queries and write Python scripts.
                </CardDescription>
              </CardHeader>
              
              <CardContent className="p-0 pt-8 space-y-7">
                {/* Current status */}
                <div className="space-y-2.5">
                  <Label className="text-sm font-semibold text-foreground/90 block mb-1.5">Current Key Status</Label>
                  <div className="flex items-center gap-3">
                    <Input
                      type="text"
                      disabled
                      value={apiKey ? `••••••••••••••••${apiKey.substring(apiKey.length - 8)}` : 'No API key configured'}
                      className="bg-muted/40 text-muted-foreground border-border text-sm font-mono font-medium h-12 px-4 flex-1"
                    />
                    {apiKey ? (
                      <Badge className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-bold px-3.5 h-12 text-xs shrink-0 rounded-lg flex items-center justify-center gap-1.5 shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Connected
                      </Badge>
                    ) : (
                      <Badge className="bg-rose-500/10 text-rose-500 border border-rose-500/20 font-bold px-3.5 h-12 text-xs shrink-0 rounded-lg flex items-center justify-center gap-1.5 shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Disconnected
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Model select */}
                <div className="space-y-2.5">
                  <Label htmlFor="settings-model-select" className="text-sm font-semibold text-foreground/90 block mb-1.5">Active AI Model</Label>
                  <Select 
                    value={selectedModel} 
                    onValueChange={async (val) => {
                      if (val) {
                        await setSelectedModel(val);
                        if (val === 'llama3.2') {
                          toast.success(`Active model set to Llama 3.2 (3B) Local`);
                        } else {
                          toast.success(`Active model set to ${val}`);
                        }
                      }
                    }}
                  >
                    <SelectTrigger id="settings-model-select" className="w-full bg-background border-border text-foreground text-sm h-12 px-4 rounded-lg">
                      <SelectValue placeholder="Select a model" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border border-border rounded-xl">
                      <SelectItem value="gemini-2.5-flash" className="cursor-pointer text-xs font-semibold">Gemini 2.5 Flash (Cloud)</SelectItem>
                      <SelectItem value="llama3.2" className="cursor-pointer text-xs font-semibold">Llama 3.2 (3B) (Local)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator className="bg-border" />

                {/* Change key */}
                <div className="space-y-2.5">
                  <Label htmlFor="change-key" className="text-sm font-semibold text-foreground/90 block mb-1.5">Update API Key</Label>
                  <div className="flex gap-3">
                    <Input
                      id="change-key"
                      type="password"
                      placeholder="Enter new Gemini API key"
                      value={newKey}
                      onChange={(e) => setNewKey(e.target.value)}
                      className="border-border focus:border-blue-500 focus:ring-blue-500 bg-background text-foreground text-sm font-mono h-12 px-4 rounded-lg flex-1"
                      disabled={isUpdatingKey}
                    />
                    <Button
                      onClick={handleUpdateKey}
                      disabled={isUpdatingKey || !newKey.trim()}
                      className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer px-6 h-12 text-sm font-bold rounded-lg shrink-0 shadow-xs transition-all"
                    >
                      {isUpdatingKey ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Saving...
                        </>
                      ) : (
                        'Save Key'
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Python Tab Content */}
          <TabsContent value="python" className="m-0 focus-visible:outline-none">
            <Card className="border border-border bg-card shadow-sm rounded-xl overflow-hidden p-6 md:p-8">
              <CardHeader className="p-0 pb-6 border-b border-border space-y-2">
                <div className="flex items-center gap-2 text-foreground">
                  <Cpu size={22} className="text-blue-500" />
                  <CardTitle className="text-lg font-bold">Python Environment Settings</CardTitle>
                </div>
                <CardDescription className="text-xs text-muted-foreground font-medium leading-normal">
                  Review your local Python environment properties and install visualization libraries.
                </CardDescription>
              </CardHeader>
              
              <CardContent className="p-0 pt-8 space-y-7">
                {/* Env command info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5 bg-muted/20 p-4 border border-border rounded-xl">
                    <span className="text-xs font-semibold text-foreground/90 block mb-1">Detected Command</span>
                    <span className="text-xs font-mono font-bold text-foreground/90 truncate block select-all">{pythonCommand || 'None'}</span>
                  </div>
                  <div className="space-y-1.5 bg-muted/20 p-4 border border-border rounded-xl">
                    <span className="text-xs font-semibold text-foreground/90 block mb-1">Interpreter Version</span>
                    <span className="text-xs font-mono font-bold text-foreground/90 block">{pythonVersion || 'Not Detected'}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-muted-foreground font-medium">Compiler paths changed? Rescan environment.</span>
                  <Button
                    variant="outline"
                    onClick={handleRedetectPython}
                    disabled={isPythonChecking}
                    className="border-border text-foreground hover:bg-muted cursor-pointer h-12 text-sm px-5 font-bold rounded-lg transition-colors"
                  >
                    {isPythonChecking ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Scanning...
                      </>
                    ) : (
                      <>
                        <RefreshCw size={14} className="mr-2" /> Re-detect Python
                      </>
                    )}
                  </Button>
                </div>

                <Separator className="bg-border" />

                {/* Libraries list */}
                <div className="space-y-4">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-muted/15 border border-border p-5 rounded-xl">
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                        <FileCode2 size={16} className="text-blue-500" />
                        Scientific Python Stack Installer
                      </h4>
                      <p className="text-xs text-muted-foreground leading-normal max-w-md font-medium">
                        Install the required libraries for high-quality figures: matplotlib, numpy, scipy, pandas, seaborn, scikit-learn, networkx, pillow.
                      </p>
                    </div>

                    <Button
                      onClick={handleInstallDeps}
                      disabled={isInstallingDeps || !pythonVersion}
                      className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer h-12 px-6 text-sm font-bold rounded-lg shadow-xs transition-colors shrink-0"
                    >
                      {isInstallingDeps ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Installing...
                        </>
                      ) : (
                        'Install Stack'
                      )}
                    </Button>
                  </div>

                  {isInstallingDeps && (
                    <div className="text-xs font-mono text-blue-500 bg-blue-500/10 p-3 rounded-lg border border-blue-500/20 flex items-center gap-2.5">
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>Progress: {installProgress}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    {RECOMMENDED_LIBS.map((lib) => (
                      <div key={lib.name} className="flex items-start gap-3 p-3 border border-border/50 rounded-lg bg-muted/10">
                        <div className="p-1.5 bg-muted rounded-md text-muted-foreground mt-0.5 shrink-0">
                          <Package size={14} />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-foreground font-mono block">{lib.name}</span>
                          <span className="text-[10px] text-muted-foreground font-medium block leading-normal">{lib.desc}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Output Tab Content */}
          <TabsContent value="output" className="m-0 focus-visible:outline-none">
            <Card className="border border-border bg-card shadow-sm rounded-xl overflow-hidden p-6 md:p-8">
              <CardHeader className="p-0 pb-6 border-b border-border space-y-2">
                <div className="flex items-center gap-2 text-foreground">
                  <FolderOpen size={22} className="text-blue-500" />
                  <CardTitle className="text-lg font-bold">Export & Sandbox Preferences</CardTitle>
                </div>
                <CardDescription className="text-xs text-muted-foreground font-medium leading-normal">
                  Configure default directories, visual style templates, and rendering settings.
                </CardDescription>
              </CardHeader>
              
              <CardContent className="p-0 pt-8 space-y-7">
                {/* Default Save Folder */}
                <div className="space-y-2.5">
                  <Label className="text-sm font-semibold text-foreground/90 block mb-1.5">Default Save Directory</Label>
                  <div className="flex gap-3">
                    <Input
                      disabled
                      value={defaultSavePath || 'Prompted on save (Recommended)'}
                      className="bg-muted/40 text-muted-foreground border-border text-sm font-medium h-12 px-4 flex-1"
                    />
                    <Button
                      variant="outline"
                      onClick={handleBrowseFolder}
                      className="border-border text-foreground hover:bg-muted cursor-pointer h-12 px-5 text-sm font-bold rounded-lg shrink-0 flex items-center gap-2 transition-colors"
                    >
                      <FolderOpen size={16} />
                      Browse
                    </Button>
                  </div>
                </div>

                <Separator className="bg-border" />

                {/* Default Figure Style Theme */}
                <div className="flex items-center justify-between gap-6">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-foreground/90 block">Default Figure Style Theme</span>
                    <span className="text-[11px] text-muted-foreground font-medium block">Scientific formatting preset to apply to figures.</span>
                  </div>
                  <Select 
                    value={defaultTheme} 
                    onValueChange={(val) => updateSettings({ defaultTheme: val as any })}
                  >
                    <SelectTrigger className="w-[180px] bg-background border-border text-foreground text-sm h-12 px-4 rounded-lg shrink-0">
                      <SelectValue placeholder="Select Theme" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border border-border rounded-xl">
                      <SelectItem value="academic" className="cursor-pointer text-xs">Academic (Light)</SelectItem>
                      <SelectItem value="academic-dark" className="cursor-pointer text-xs font-semibold">Academic (Dark)</SelectItem>
                      <SelectItem value="minimal" className="cursor-pointer text-xs">Minimalist</SelectItem>
                      <SelectItem value="warm-editorial" className="cursor-pointer text-xs">Warm Editorial</SelectItem>
                      <SelectItem value="colorblind" className="cursor-pointer text-xs">Colorblind Safe</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator className="bg-border" />

                {/* Default DPI */}
                <div className="flex items-center justify-between gap-6">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-foreground/90 block">Default Figure Resolution</span>
                    <span className="text-[11px] text-muted-foreground font-medium block">DPI setting to apply during pipeline run.</span>
                  </div>
                  <Select 
                    value={String(defaultDpi)} 
                    onValueChange={(val) => {
                      if (val) updateSettings({ defaultDpi: parseInt(val) });
                    }}
                  >
                    <SelectTrigger className="w-[180px] bg-background border-border text-foreground text-sm h-12 px-4 rounded-lg shrink-0">
                      <SelectValue placeholder="Select DPI" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border border-border rounded-xl">
                      <SelectItem value="150" className="cursor-pointer text-xs">150 DPI (Draft)</SelectItem>
                      <SelectItem value="300" className="cursor-pointer text-xs font-semibold">300 DPI (Standard)</SelectItem>
                      <SelectItem value="600" className="cursor-pointer text-xs">600 DPI (High-Res)</SelectItem>
                      <SelectItem value="1200" className="cursor-pointer text-xs">1200 DPI (Ultra)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator className="bg-border" />

                {/* Default Format */}
                <div className="flex items-center justify-between gap-6">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-foreground/90 block">Default Output Format</span>
                    <span className="text-[11px] text-muted-foreground font-medium block">Vector graphic formats are recommended for journals.</span>
                  </div>
                  <RadioGroup 
                    value={defaultFormat} 
                    onValueChange={(val) => updateSettings({ defaultFormat: val as any })}
                    className="flex gap-5 shrink-0"
                  >
                    <div className="flex items-center space-x-1.5">
                      <RadioGroupItem value="png" id="f-png" className="cursor-pointer text-blue-600" />
                      <Label htmlFor="f-png" className="text-xs cursor-pointer text-foreground/80 font-semibold">PNG</Label>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <RadioGroupItem value="svg" id="f-svg" className="cursor-pointer text-blue-600" />
                      <Label htmlFor="f-svg" className="text-xs cursor-pointer text-foreground/80 font-semibold">SVG</Label>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <RadioGroupItem value="pdf" id="f-pdf" className="cursor-pointer text-blue-600" />
                      <Label htmlFor="f-pdf" className="text-xs cursor-pointer text-foreground/80 font-semibold">PDF</Label>
                    </div>
                  </RadioGroup>
                </div>

                <Separator className="bg-border" />

                {/* Toggles */}
                <div className="space-y-4 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-foreground/90 block">Auto-save to gallery</span>
                      <span className="text-[11px] text-muted-foreground font-medium block">Add every successful render to your gallery database.</span>
                    </div>
                    <Switch
                      checked={autoSaveToGallery}
                      onCheckedChange={(val) => updateSettings({ autoSaveToGallery: val })}
                      className="cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-foreground/90 block">Keep script temp files</span>
                      <span className="text-[11px] text-muted-foreground font-medium block">Do not erase generated .py codes from workspace temp caches.</span>
                    </div>
                    <Switch
                      checked={keepTempFiles}
                      onCheckedChange={(val) => updateSettings({ keepTempFiles: val })}
                      className="cursor-pointer"
                    />
                  </div>
                </div>

                <Separator className="bg-border" />

                {/* Destructive Cache Clean */}
                <div className="flex items-center justify-between pt-1">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-rose-500 block">Sandbox Cache Clean</span>
                    <span className="text-[11px] text-muted-foreground font-medium block">Wipe all transient scripts and renderings from temp folders.</span>
                  </div>
                  <Button
                    variant="outline"
                    onClick={handleClearTemp}
                    className="border-rose-500/30 text-rose-500 dark:text-rose-450 hover:bg-rose-500/10 cursor-pointer h-12 px-5 text-sm font-bold rounded-lg flex items-center gap-2 transition-colors"
                  >
                    <Trash2 size={14} />
                    Clear Cache
                  </Button>
                </div>

                <Separator className="bg-border" />

                {/* Hard Reset */}
                <div className="border border-rose-500/30 bg-rose-500/5 p-5 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                      <ShieldAlert size={18} />
                      <span className="text-sm font-bold block">Reset Application Database</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground leading-normal block max-w-xl font-medium">
                      Erase all API credentials, settings, history logs, and gallery files. This action cannot be undone.
                    </span>
                  </div>
                  <Button
                    onClick={handleHardReset}
                    className="bg-rose-600 hover:bg-rose-700 text-white cursor-pointer h-12 px-5 text-sm font-bold rounded-lg shadow-xs transition-colors shrink-0"
                  >
                    Factory Reset App
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* About Tab Content */}
          <TabsContent value="about" className="m-0 focus-visible:outline-none">
            <Card className="border border-border bg-card shadow-sm rounded-xl overflow-hidden p-6 md:p-8">
              <CardContent className="flex flex-col items-center text-center p-0 space-y-6 select-none">
                {/* Logo */}
                <div className="flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl shadow-md transform hover:scale-105 transition-transform duration-300">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="white"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-8 h-8"
                  >
                    <g transform="translate(-1, 2) scale(0.9)">
                      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                    </g>
                    <path d="M19 3h3l-3 4h3" strokeWidth="2" />
                    <path d="M15 7h2.5l-2.5 3h2.5" strokeWidth="1.6" />
                    <path d="M11 11h2l-2 2.5h2" strokeWidth="1.2" />
                  </svg>
                </div>
 
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-foreground">Snooze Desktop</h3>
                  <p className="text-xs text-muted-foreground font-semibold font-mono bg-muted border border-border px-3 py-0.5 rounded-full inline-block">
                    Version {appVersion}
                  </p>
                </div>
 
                <p className="text-xs text-muted-foreground max-w-md leading-relaxed font-medium">
                  Snooze is an open-source, fully local scientific figure designer built to help researchers draft publication-quality illustrations using natural language. Under the hood, it pairs Gemini 2.5 Flash's comprehension with a local, sandboxed Python environment.
                </p>

                <div className="w-full max-w-sm pt-5 border-t border-border flex justify-center gap-6 text-[10px] font-bold text-muted-foreground">
                  <span>MIT License</span>
                  <span>•</span>
                  <span>Next.js 15</span>
                  <span>•</span>
                  <span>Electron 32</span>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
