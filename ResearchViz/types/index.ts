export interface GenerationRecord {
  id: string;
  prompt: string;
  figureType: string;
  publication: string;
  script: string;
  imagePath: string;
  imageData: string; // base64 representation of thumbnail/full image
  createdAt: string; // ISO String to support JSON serialization
  dpi: number;
  format: string;
}

export interface GalleryItem extends GenerationRecord {
  name: string;
  tags: string[];
  isFavorite: boolean;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  type: 'select' | 'radio' | 'checkbox' | 'textarea' | 'slider' | 'input';
  options?: string[];
  placeholder?: string;
  required: boolean;
  min?: number;
  max?: number;
}

export interface GeminiClarificationResponse {
  understood_intent: string;
  figure_type: string;
  questions: ClarificationQuestion[];
}

export interface GeminiScriptResponse {
  script: string;
  explanation: string;
  libraries_required: string[];
  estimated_time_seconds: number;
  output_filename: string;
}

export interface PythonExecutionResult {
  success: boolean;
  imageData?: string;
  outputPath?: string;
  stdout?: string;
  stderr?: string;
  error?: string;
}

export interface PaperHistoryRecord {
  id: string;
  concept: string;
  venue: string;
  title: string;
  draftData: any; // PaperDraftResponse type from gemini.ts
  noveltyData: any; // MarketNoveltyResponse type from gemini.ts
  refinementHistory: Array<{ role: 'user' | 'assistant'; content: string; timestamp: string }>;
  createdAt: string;
}
