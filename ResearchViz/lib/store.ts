import { create } from 'zustand';
import { electronBridge } from './electron-bridge';
import { GenerationRecord, GalleryItem, PythonExecutionResult, PaperHistoryRecord } from '../types';

interface ExecutionLog {
  type: 'stdout' | 'stderr' | 'system';
  message: string;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  analysis?: string;
  suggestions?: Array<{
    title: string;
    type: string;
    description: string;
    suggested_prompt: string;
  }>;
}

interface SnoozeStore {
  // Onboarding
  isOnboarded: boolean;
  apiKey: string | null;
  selectedModel: string;
  pythonCommand: string | null;
  pythonVersion: string | null;
  isPythonChecking: boolean;
  
  // Current Generation
  currentPrompt: string;
  figureType: string | null;
  clarificationAnswers: Record<string, any> | null;
  generatedScript: string | null;
  generatedExplanation: string | null;
  requiredLibraries: string[];
  generationStatus: 'idle' | 'clarifying' | 'scripting' | 'executing' | 'done' | 'error';
  generationError: string | null;
  currentImage: string | null; // base64
  currentImagePath: string | null;
  executionLogs: ExecutionLog[];
  lastExecutedAt: number;
  triggerGenerationOnLoad: boolean;
  
  // Saved data
  history: GenerationRecord[];
  paperHistory: PaperHistoryRecord[];
  gallery: GalleryItem[];
  chatHistory: ChatMessage[];
  activePaper: PaperHistoryRecord | null;
  
  // User Preferences / Settings
  defaultDpi: number;
  defaultFormat: 'png' | 'svg' | 'pdf';
  defaultSavePath: string;
  autoSaveToGallery: boolean;
  keepTempFiles: boolean;
  defaultTheme: 'academic' | 'academic-dark' | 'minimal' | 'warm-editorial' | 'colorblind';
  
  // Hydration state
  isHydrated: boolean;
  
  // Navigation transition state
  isNavigating: boolean;

  // Preferences Profile
  usePreferencesProfile: boolean;
  prefPublicationVenue: string;
  prefColumnFormat: string;
  prefColorMode: string;
  prefDpi: string;
  prefDataSource: string;
  prefStylePreference: string[];
  prefAdditionalNotes: string;

  // Actions
  initStore: () => Promise<void>;
  setOnboarded: (val: boolean) => Promise<void>;
  setApiKey: (key: string) => Promise<void>;
  setSelectedModel: (model: string) => Promise<void>;
  checkPython: () => Promise<{ available: boolean; version: string | null; command: string | null }>;
  setCurrentPrompt: (prompt: string) => void;
  setFigureType: (type: string | null) => void;
  setTriggerGenerationOnLoad: (val: boolean) => void;
  setClarificationAnswers: (answers: Record<string, any>) => void;
  setGeneratedScript: (script: string, explanation?: string, libs?: string[]) => void;
  setGenerationStatus: (status: SnoozeStore['generationStatus'], error?: string | null) => void;
  setCurrentImage: (imageData: string | null, imagePath: string | null) => void;
  runPythonScript: (outputFilename: string) => Promise<PythonExecutionResult>;
  addLog: (type: 'stdout' | 'stderr' | 'system', message: string) => void;
  clearLogs: () => void;
  setIsNavigating: (val: boolean) => void;
  
  // Gallery actions
  saveToGallery: (name: string, tags?: string[]) => Promise<void>;
  deleteFromGallery: (id: string) => Promise<void>;
  toggleFavoriteGalleryItem: (id: string) => Promise<void>;

  // History actions
  deleteFromHistory: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  addToHistory: (record: Omit<GenerationRecord, 'id' | 'createdAt'>) => Promise<GenerationRecord>;
  addChatMessage: (msg: ChatMessage) => Promise<void>;
  clearChatHistory: () => Promise<void>;

  // Paper History actions
  addPaperToHistory: (record: Omit<PaperHistoryRecord, 'id' | 'createdAt'>) => Promise<PaperHistoryRecord>;
  updatePaperInHistory: (id: string, recordData: Partial<Omit<PaperHistoryRecord, 'id' | 'createdAt'>>) => Promise<void>;
  deletePaperFromHistory: (id: string) => Promise<void>;
  clearPaperHistory: () => Promise<void>;
  setActivePaper: (paper: PaperHistoryRecord | null) => void;

  // Settings actions
  updateSettings: (settings: {
    defaultDpi?: number;
    defaultFormat?: 'png' | 'svg' | 'pdf';
    defaultSavePath?: string;
    autoSaveToGallery?: boolean;
    keepTempFiles?: boolean;
    defaultTheme?: 'academic' | 'academic-dark' | 'minimal' | 'warm-editorial' | 'colorblind';
  }) => Promise<void>;
  updatePreferencesProfile: (prefs: Partial<{
    usePreferencesProfile: boolean;
    prefPublicationVenue: string;
    prefColumnFormat: string;
    prefColorMode: string;
    prefDpi: string;
    prefDataSource: string;
    prefStylePreference: string[];
    prefAdditionalNotes: string;
  }>) => Promise<void>;
  resetAll: () => Promise<void>;
  resetCurrentGeneration: () => void;
}

export const useStore = create<SnoozeStore>((set, get) => ({
  isOnboarded: false,
  apiKey: null,
  selectedModel: 'gemini-2.5-flash',
  pythonCommand: null,
  pythonVersion: null,
  isPythonChecking: false,
  
  currentPrompt: '',
  figureType: null,
  clarificationAnswers: null,
  generatedScript: null,
  generatedExplanation: null,
  requiredLibraries: [],
  generationStatus: 'idle',
  generationError: null,
  currentImage: null,
  currentImagePath: null,
  executionLogs: [],
  lastExecutedAt: 0,
  triggerGenerationOnLoad: false,
  
  history: [],
  paperHistory: [],
  activePaper: null,
  gallery: [],
  chatHistory: [],
  
  defaultDpi: 300,
  defaultFormat: 'png',
  defaultSavePath: '',
  autoSaveToGallery: true,
  keepTempFiles: false,
  defaultTheme: 'academic-dark',
  isHydrated: false,
  isNavigating: false,

  usePreferencesProfile: false,
  prefPublicationVenue: 'arXiv preprint only',
  prefColumnFormat: 'Single column (full width)',
  prefColorMode: 'Full color (RGB)',
  prefDpi: '300 DPI (standard print)',
  prefDataSource: 'No — use realistic placeholder/example data',
  prefStylePreference: ['Clean/minimal (academic standard)'],
  prefAdditionalNotes: '',

  initStore: async () => {
    if (get().isHydrated) return;
    try {
      const apiKey = await electronBridge.store.get('apiKey') || null;
      let selectedModel = await electronBridge.store.get('selectedModel') || 'gemini-2.5-flash';
      const isOnboarded = await electronBridge.store.get('isOnboarded') || false;
      const defaultDpi = await electronBridge.store.get('defaultDpi') || 300;
      const defaultFormat = await electronBridge.store.get('defaultFormat') || 'png';
      const defaultSavePath = await electronBridge.store.get('defaultSavePath') || '';
      const autoSaveToGallery = await electronBridge.store.get('autoSaveToGallery') !== false;
      const keepTempFiles = await electronBridge.store.get('keepTempFiles') === true;
      const defaultTheme = await electronBridge.store.get('defaultTheme') || 'academic-dark';
      
      const usePreferencesProfile = await electronBridge.store.get('usePreferencesProfile') === true;
      const prefPublicationVenue = await electronBridge.store.get('prefPublicationVenue') || 'arXiv preprint only';
      const prefColumnFormat = await electronBridge.store.get('prefColumnFormat') || 'Single column (full width)';
      const prefColorMode = await electronBridge.store.get('prefColorMode') || 'Full color (RGB)';
      const prefDpi = await electronBridge.store.get('prefDpi') || '300 DPI (standard print)';
      const prefDataSource = await electronBridge.store.get('prefDataSource') || 'No — use realistic placeholder/example data';
      const prefStylePreference = await electronBridge.store.get('prefStylePreference') || ['Clean/minimal (academic standard)'];
      const prefAdditionalNotes = await electronBridge.store.get('prefAdditionalNotes') || '';

      const historyRaw = await electronBridge.store.get('history') || [];
      const paperHistoryRaw = await electronBridge.store.get('paperHistory') || [];
      const galleryRaw = await electronBridge.store.get('gallery') || [];
      const chatHistoryRaw = await electronBridge.store.get('chatHistory') || [];

      // Parse JSON dates
      const history = Array.isArray(historyRaw) ? historyRaw : [];
      const paperHistory = Array.isArray(paperHistoryRaw) ? paperHistoryRaw : [];
      const gallery = Array.isArray(galleryRaw) ? galleryRaw : [];
      const chatHistory = Array.isArray(chatHistoryRaw) ? chatHistoryRaw : [];

      set({
        apiKey,
        selectedModel,
        isOnboarded,
        defaultDpi,
        defaultFormat,
        defaultSavePath,
        autoSaveToGallery,
        keepTempFiles,
        defaultTheme,
        usePreferencesProfile,
        prefPublicationVenue,
        prefColumnFormat,
        prefColorMode,
        prefDpi,
        prefDataSource,
        prefStylePreference,
        prefAdditionalNotes,
        history,
        paperHistory,
        gallery,
        chatHistory,
        isHydrated: true
      });
      
      // Check Python on startup
      await get().checkPython();
    } catch (err) {
      console.error('Failed to initialize store', err);
      set({ isHydrated: true });
    }
  },

  setOnboarded: async (val) => {
    await electronBridge.store.set('isOnboarded', val);
    set({ isOnboarded: val });
  },

  setApiKey: async (key) => {
    const trimmed = key.trim();
    await electronBridge.store.set('apiKey', trimmed);
    set({ apiKey: trimmed });
  },

  setSelectedModel: async (model) => {
    const trimmed = model.trim();
    await electronBridge.store.set('selectedModel', trimmed);
    set({ selectedModel: trimmed });
  },

  checkPython: async () => {
    set({ isPythonChecking: true });
    try {
      const res = await electronBridge.python.check();
      set({
        pythonCommand: res.command,
        pythonVersion: res.version,
        isPythonChecking: false
      });
      return res;
    } catch (e) {
      set({ isPythonChecking: false });
      return { available: false, version: null, command: null };
    }
  },

  setCurrentPrompt: (prompt) => set({ currentPrompt: prompt }),
  
  setFigureType: (type) => set({ figureType: type }),

  setTriggerGenerationOnLoad: (val) => set({ triggerGenerationOnLoad: val }),
 
  setClarificationAnswers: (answers) => set({ clarificationAnswers: answers }),
 
  setGeneratedScript: (script, explanation = '', libs = []) => 
    set({ 
      generatedScript: script, 
      generatedExplanation: explanation, 
      requiredLibraries: libs 
    }),
 
  setGenerationStatus: (status, error = null) => 
    set({ generationStatus: status, generationError: error }),
 
  setCurrentImage: (imageData, imagePath) => 
    set({ currentImage: imageData, currentImagePath: imagePath }),
 
  resetCurrentGeneration: () => set({
    currentPrompt: '',
    figureType: null,
    clarificationAnswers: null,
    generatedScript: null,
    generatedExplanation: null,
    requiredLibraries: [],
    generationStatus: 'idle',
    currentImage: null,
    currentImagePath: null,
    executionLogs: [],
    lastExecutedAt: 0,
    triggerGenerationOnLoad: false
  }),

  runPythonScript: async (outputFilename) => {
    const { generatedScript } = get();
    if (!generatedScript) {
      return { success: false, error: 'No script generated' };
    }

    set({ generationStatus: 'executing', executionLogs: [] });
    get().addLog('system', 'Spawning Python sandbox process...');

    // Subscribe to python logs (stdout/stderr)
    // Note: preload registers a listener we can leverage if we set up channel subscriptions.
    // In our bridge, let's setup a hook.
    // Wait, the main process sends log messages via 'python:log'.
    // We need to listen to 'python:log' inside the renderer.
    // Let's bind it.
    if (typeof window !== 'undefined' && window.electron) {
      window.electron.removeAllListeners('python:log');
      window.electron.on('python:log', (_event: any, log: any) => {
        get().addLog(log.type, log.message);
      });
    }

    try {
      const result: PythonExecutionResult = await electronBridge.python.execute(
        generatedScript, 
        outputFilename
      );
      
      if (typeof window !== 'undefined' && window.electron) {
        window.electron.removeAllListeners('python:log');
      }

      if (result.success && result.imageData && result.outputPath) {
        set({
          currentImage: result.imageData,
          currentImagePath: result.outputPath,
          generationStatus: 'done',
          lastExecutedAt: Date.now()
        });
        
        // Auto add to history
        await get().addToHistory({
          prompt: get().currentPrompt,
          figureType: get().figureType || 'custom',
          publication: get().clarificationAnswers?.publication_venue || 'arXiv preprint only',
          script: generatedScript,
          imagePath: result.outputPath,
          imageData: result.imageData,
          dpi: get().clarificationAnswers?.dpi 
            ? parseInt(get().clarificationAnswers?.dpi) 
            : get().defaultDpi,
          format: get().defaultFormat,
        });

        // Auto save to gallery if enabled
        if (get().autoSaveToGallery) {
          const name = `Figure ${get().history.length + 1}`;
          await get().saveToGallery(name, [get().figureType || 'custom']);
        }
      } else {
        // Auto-Recovery feature: Check for ModuleNotFoundError
        const errorStr = result.error || '';
        const match = errorStr.match(/ModuleNotFoundError:\s*No\s*module\s*named\s*['"]([^'"]+)['"]/i);
        
        if (match && match[1]) {
          const missingModule = match[1];
          get().addLog('system', `Auto-Recovery: Detected missing module "${missingModule}"`);
          get().addLog('system', `Installing missing module: pip install ${missingModule}...`);
          
          // Try to install dependency
          const installRes = await electronBridge.python.installDeps([missingModule]);
          if (installRes.success) {
            get().addLog('system', `Successfully installed "${missingModule}". Retrying python run...`);
            
            // Re-subscribe to logs
            if (typeof window !== 'undefined' && window.electron) {
              window.electron.removeAllListeners('python:log');
              window.electron.on('python:log', (_event: any, log: any) => {
                get().addLog(log.type, log.message);
              });
            }
            
            // Re-run execution
            const retryResult = await electronBridge.python.execute(
              generatedScript,
              outputFilename
            );
            
            if (typeof window !== 'undefined' && window.electron) {
              window.electron.removeAllListeners('python:log');
            }
            
            if (retryResult.success && retryResult.imageData && retryResult.outputPath) {
              set({
                currentImage: retryResult.imageData,
                currentImagePath: retryResult.outputPath,
                generationStatus: 'done',
                lastExecutedAt: Date.now()
              });
              
              await get().addToHistory({
                prompt: get().currentPrompt,
                figureType: get().figureType || 'custom',
                publication: get().clarificationAnswers?.publication_venue || 'arXiv preprint only',
                script: generatedScript,
                imagePath: retryResult.outputPath,
                imageData: retryResult.imageData,
                dpi: get().clarificationAnswers?.dpi 
                  ? parseInt(get().clarificationAnswers?.dpi) 
                  : get().defaultDpi,
                format: get().defaultFormat,
              });
              
              if (get().autoSaveToGallery) {
                const name = `Figure ${get().history.length + 1}`;
                await get().saveToGallery(name, [get().figureType || 'custom']);
              }
              return retryResult;
            } else {
              set({ 
                generationStatus: 'error', 
                generationError: retryResult.error || 'Retry after auto-recovery failed.' 
              });
              return retryResult;
            }
          } else {
            get().addLog('stderr', `Auto-Recovery: Failed to install package "${missingModule}".`);
          }
        }

        set({ 
          generationStatus: 'error', 
          generationError: result.error || 'Unknown script error' 
        });
      }
      return result;
    } catch (err) {
      if (typeof window !== 'undefined' && window.electron) {
        window.electron.removeAllListeners('python:log');
      }
      const errMsg = String(err);
      set({ generationStatus: 'error', generationError: errMsg });
      get().addLog('stderr', errMsg);
      return { success: false, error: errMsg };
    }
  },

  addLog: (type, message) => {
    const newLog: ExecutionLog = {
      type,
      message,
      timestamp: new Date().toLocaleTimeString()
    };
    set((state) => ({
      executionLogs: [...state.executionLogs, newLog]
    }));
  },

  clearLogs: () => set({ executionLogs: [] }),

  addToHistory: async (recordData) => {
    const newRecord: GenerationRecord = {
      ...recordData,
      id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString()
    };

    const updatedHistory = [newRecord, ...get().history];
    set({ history: updatedHistory });
    await electronBridge.store.set('history', updatedHistory);
    return newRecord;
  },

  deleteFromHistory: async (id) => {
    const updatedHistory = get().history.filter(h => h.id !== id);
    set({ history: updatedHistory });
    await electronBridge.store.set('history', updatedHistory);
  },

  clearHistory: async () => {
    set({ history: [] });
    await electronBridge.store.set('history', []);
  },

  addPaperToHistory: async (recordData) => {
    const newRecord: PaperHistoryRecord = {
      ...recordData,
      id: `paper_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString()
    };
    const updatedHistory = [newRecord, ...get().paperHistory];
    set({ paperHistory: updatedHistory });
    await electronBridge.store.set('paperHistory', updatedHistory);
    return newRecord;
  },

  deletePaperFromHistory: async (id) => {
    const updatedHistory = get().paperHistory.filter(h => h.id !== id);
    set({ paperHistory: updatedHistory });
    await electronBridge.store.set('paperHistory', updatedHistory);
  },

  updatePaperInHistory: async (id, recordData) => {
    const updatedHistory = get().paperHistory.map(p => {
      if (p.id === id) {
        return { ...p, ...recordData };
      }
      return p;
    });
    set({ paperHistory: updatedHistory });
    await electronBridge.store.set('paperHistory', updatedHistory);
  },

  clearPaperHistory: async () => {
    set({ paperHistory: [] });
    await electronBridge.store.set('paperHistory', []);
  },

  setActivePaper: (paper) => set({ activePaper: paper }),

  saveToGallery: async (name, tags = []) => {
    const { currentImage, currentImagePath, currentPrompt, figureType, clarificationAnswers, generatedScript } = get();
    if (!currentImage || !currentImagePath) return;

    // Create unique ID
    const id = `gal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const galleryRecord: GalleryItem = {
      id,
      prompt: currentPrompt,
      figureType: figureType || 'custom',
      publication: clarificationAnswers?.publication_venue || 'arXiv preprint only',
      script: generatedScript || '',
      imagePath: currentImagePath,
      imageData: currentImage,
      createdAt: new Date().toISOString(),
      dpi: clarificationAnswers?.dpi ? parseInt(clarificationAnswers.dpi) : get().defaultDpi,
      format: get().defaultFormat,
      name,
      tags: tags.length > 0 ? tags : [figureType || 'custom'],
      isFavorite: false
    };

    const updatedGallery = [galleryRecord, ...get().gallery];
    set({ gallery: updatedGallery });
    await electronBridge.store.set('gallery', updatedGallery);
  },

  deleteFromGallery: async (id) => {
    const updatedGallery = get().gallery.filter(g => g.id !== id);
    set({ gallery: updatedGallery });
    await electronBridge.store.set('gallery', updatedGallery);
  },

  toggleFavoriteGalleryItem: async (id) => {
    const updatedGallery = get().gallery.map(g => {
      if (g.id === id) {
        return { ...g, isFavorite: !g.isFavorite };
      }
      return g;
    });
    set({ gallery: updatedGallery });
    await electronBridge.store.set('gallery', updatedGallery);
  },

  updateSettings: async (settings) => {
    const updates: Partial<SnoozeStore> = {};
    
    if (settings.defaultDpi !== undefined) {
      await electronBridge.store.set('defaultDpi', settings.defaultDpi);
      updates.defaultDpi = settings.defaultDpi;
    }
    if (settings.defaultFormat !== undefined) {
      await electronBridge.store.set('defaultFormat', settings.defaultFormat);
      updates.defaultFormat = settings.defaultFormat;
    }
    if (settings.defaultSavePath !== undefined) {
      await electronBridge.store.set('defaultSavePath', settings.defaultSavePath);
      updates.defaultSavePath = settings.defaultSavePath;
    }
    if (settings.autoSaveToGallery !== undefined) {
      await electronBridge.store.set('autoSaveToGallery', settings.autoSaveToGallery);
      updates.autoSaveToGallery = settings.autoSaveToGallery;
    }
    if (settings.keepTempFiles !== undefined) {
      await electronBridge.store.set('keepTempFiles', settings.keepTempFiles);
      updates.keepTempFiles = settings.keepTempFiles;
    }
    if (settings.defaultTheme !== undefined) {
      await electronBridge.store.set('defaultTheme', settings.defaultTheme);
      updates.defaultTheme = settings.defaultTheme;
    }

    set(updates);
  },

  setIsNavigating: (val) => set({ isNavigating: val }),

  updatePreferencesProfile: async (prefs) => {
    const updates: Partial<SnoozeStore> = {};
    for (const [key, val] of Object.entries(prefs)) {
      await electronBridge.store.set(key, val);
      (updates as any)[key] = val;
    }
    set(updates);
  },

  addChatMessage: async (msg) => {
    const updated = [...get().chatHistory, msg];
    set({ chatHistory: updated });
    await electronBridge.store.set('chatHistory', updated);
  },

  clearChatHistory: async () => {
    set({ chatHistory: [] });
    await electronBridge.store.set('chatHistory', []);
  },

  resetAll: async () => {
    await electronBridge.store.delete('apiKey');
    await electronBridge.store.delete('selectedModel');
    await electronBridge.store.delete('isOnboarded');
    await electronBridge.store.delete('history');
    await electronBridge.store.delete('paperHistory');
    await electronBridge.store.delete('gallery');
    await electronBridge.store.delete('defaultTheme');
    await electronBridge.store.delete('usePreferencesProfile');
    await electronBridge.store.delete('prefPublicationVenue');
    await electronBridge.store.delete('prefColumnFormat');
    await electronBridge.store.delete('prefColorMode');
    await electronBridge.store.delete('prefDpi');
    await electronBridge.store.delete('prefDataSource');
    await electronBridge.store.delete('prefStylePreference');
    await electronBridge.store.delete('prefAdditionalNotes');
    await electronBridge.store.delete('chatHistory');
    
    set({
      isOnboarded: false,
      apiKey: null,
      selectedModel: 'gemini-2.5-flash',
      defaultTheme: 'academic-dark',
      currentPrompt: '',
      figureType: null,
      clarificationAnswers: null,
      generatedScript: null,
      generatedExplanation: null,
      requiredLibraries: [],
      generationStatus: 'idle',
      generationError: null,
      currentImage: null,
      currentImagePath: null,
      executionLogs: [],
      history: [],
      paperHistory: [],
      activePaper: null,
      gallery: [],
      chatHistory: [],
      usePreferencesProfile: false,
      prefPublicationVenue: 'arXiv preprint only',
      prefColumnFormat: 'Single column (full width)',
      prefColorMode: 'Full color (RGB)',
      prefDpi: '300 DPI (standard print)',
      prefDataSource: 'No — use realistic placeholder/example data',
      prefStylePreference: ['Clean/minimal (academic standard)'],
      prefAdditionalNotes: ''
    });
  }
}));
