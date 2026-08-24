import { GoogleGenerativeAI } from '@google/generative-ai';
import { CLARIFICATION_SYSTEM_PROMPT } from './prompts/clarification';
import { SCRIPT_GENERATION_SYSTEM_PROMPT } from './prompts/script-gen';
import { GeminiClarificationResponse, GeminiScriptResponse } from '../types';

// Helper to clean LLM markdown wrappers before JSON parsing
function cleanJsonString(str: string): string {
  let cleaned = str.trim();
  // Remove markdown codeblock if present
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```json\s*/i, '');
    cleaned = cleaned.replace(/^```\s*/, '');
    cleaned = cleaned.replace(/```$/, '');
  }

  // Escape LaTeX commands that start with letters that are valid JSON escapes (b, t, n, r, u)
  cleaned = cleaned.replace(/\\(beta|theta|text|frac|nu|rho)/gi, '\\\\$1');

  // Escape all other backslashes not part of valid JSON escapes
  cleaned = cleaned.replace(/\\(?!["\\/bfnrtu])/g, '\\\\');

  return cleaned.trim();
}

let cachedLlamaTag: string | null = null;

async function getInstalledLlamaTag(): Promise<string> {
  if (cachedLlamaTag) return cachedLlamaTag;
  try {
    const res = await fetch('http://localhost:11434/api/tags');
    if (res.ok) {
      const data = await res.json();
      const models = data.models || [];
      // Find a model name that starts with 'llama3.2'
      const matched = models.find((m: any) => m.name.startsWith('llama3.2') || m.name === 'llama3.2');
      if (matched) {
        cachedLlamaTag = matched.name;
        return matched.name;
      }
    }
  } catch (e) {
    console.warn('Failed to fetch Ollama tags to resolve model name:', e);
  }
  return 'llama3.2'; // default fallback
}

export async function askLocalModel(
  systemPrompt: string,
  userMessage: string,
  modelName: string = 'llama3.2'
): Promise<string> {
  const url = 'http://localhost:11434/api/chat';
  
  // Resolve actual tag name dynamically if requesting llama3.2
  let targetModel = modelName;
  if (modelName === 'llama3.2') {
    targetModel = await getInstalledLlamaTag();
  }

  // Define candidate list to try in case targetModel returns 404
  const candidateModels = targetModel === 'llama3.2'
    ? ['llama3.2:3b', 'llama3.2', 'llama3.2:latest']
    : [targetModel, 'llama3.2:3b', 'llama3.2'];

  let lastError: any = null;

  for (const currentModel of candidateModels) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: currentModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage }
          ],
          stream: false,
          options: {
            temperature: 0.1,
            num_ctx: 8192,
            num_predict: 2048
          },
          format: "json"
        }),
      });

      if (response.status === 404) {
        console.warn(`Model ${currentModel} returned 404 in Ollama. Trying next fallback...`);
        continue;
      }

      if (!response.ok) {
        throw new Error(`Local model API returned status: ${response.status}`);
      }

      const data = await response.json();
      // If we succeeded with this model, cache it for future calls
      if (modelName === 'llama3.2') {
        cachedLlamaTag = currentModel;
      }
      return data.message?.content || '';
    } catch (err: any) {
      console.error(`Failed to call local model (${currentModel}):`, err);
      lastError = err;
      
      // If it's a network issue (connection refused, etc.), do not loop fallbacks
      const errStr = String(err).toLowerCase();
      if (errStr.includes('fetch') || errStr.includes('connect') || errStr.includes('network')) {
        throw err;
      }
    }
  }

  throw lastError || new Error(`Failed to call local model candidates. Is Ollama running?`);
}

export async function askGemini(
  apiKey: string,
  systemPrompt: string,
  userMessage: string,
  selectedModel?: string
): Promise<string> {
  if (selectedModel === 'llama3.2' || selectedModel === 'Llama 3.2 (3B)') {
    return askLocalModel(systemPrompt, userMessage, 'llama3.2');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  
  // Use gemini-2.5-flash exclusively as requested by the user
  const modelsToTry = ['gemini-2.5-flash'];

  let lastError: any = null;

  for (const modelName of modelsToTry) {
    try {
      // Force 'v1beta' API version for systemInstruction support
      const model = genAI.getGenerativeModel(
        {
          model: modelName,
          systemInstruction: systemPrompt,
        },
        { apiVersion: 'v1beta' }
      );

      const result = await model.generateContent(userMessage);
      return result.response.text();
    } catch (err: any) {
      console.warn(`Failed with model ${modelName}:`, err);
      lastError = err;
      
      // Fall back if it's a model not found (404), unsupported, or quota/rate limit error (429)
      const errMessage = err?.message || '';
      const errStr = (String(err) + ' ' + errMessage).toLowerCase();
      const isRecoverableError = 
        errStr.includes('not found') || 
        errStr.includes('404') || 
        errStr.includes('not supported') || 
        errStr.includes('429') || 
        errStr.includes('quota') || 
        errStr.includes('limit') || 
        errStr.includes('exhausted') ||
        err?.status === 404 ||
        err?.status === 429 ||
        err?.statusCode === 404 ||
        err?.statusCode === 429;
        
      if (!isRecoverableError) {
        throw err;
      }
    }
  }

  // If all failed, throw the last error
  throw lastError || new Error('All Gemini model fallbacks failed.');
}

export async function getClarifyingQuestions(
  apiKey: string,
  userPrompt: string,
  selectedModel?: string
): Promise<GeminiClarificationResponse> {
  const responseText = await askGemini(apiKey, CLARIFICATION_SYSTEM_PROMPT, userPrompt, selectedModel);
  const cleanedText = cleanJsonString(responseText);
  
  try {
    return JSON.parse(cleanedText) as GeminiClarificationResponse;
  } catch (e) {
    console.error('Failed to parse Gemini clarification response:', cleanedText, e);
    throw new Error('Failed to parse clarifying questions. Please try again.');
  }
}

export async function generatePythonScript(
  apiKey: string,
  userPrompt: string,
  answers: Record<string, any>,
  venueSpecs: { width: number; height: number; fontFamily: string; baseFontSize: number; dpi: number },
  selectedModel?: string,
  styleTheme?: string
): Promise<GeminiScriptResponse> {
  // Build a message summarizing user responses
  const formattedAnswers = Object.entries(answers)
    .map(([key, val]) => {
      if (Array.isArray(val)) return `- ${key}: ${val.join(', ')}`;
      return `- ${key}: ${val}`;
    })
    .join('\n');

  const activeTheme = styleTheme || 'academic';
  const customSystemPrompt = SCRIPT_GENERATION_SYSTEM_PROMPT.replace(/{style_theme}/g, activeTheme);

  const userMessage = `
ORIGINAL USER PROMPT:
"${userPrompt}"

USER CLARIFICATION ANSWERS:
${formattedAnswers}

INJECTED TARGET SPECIFICATIONS FOR SCRIPT GENERATOR:
- width_inches: ${venueSpecs.width}
- height_inches: ${venueSpecs.height}
- font_family: ${venueSpecs.fontFamily}
- base_font_size: ${venueSpecs.baseFontSize}
- label_size: ${venueSpecs.baseFontSize}
- title_size: ${venueSpecs.baseFontSize + 2}
- tick_size: ${venueSpecs.baseFontSize - 1}
- legend_size: ${venueSpecs.baseFontSize - 1}
- dpi: ${venueSpecs.dpi}
- publication: ${answers.publication_venue || 'arXiv preprint only'}
- style_theme: ${activeTheme}
- timestamp: ${new Date().toUTCString()}
`;

  const responseText = await askGemini(apiKey, customSystemPrompt, userMessage, selectedModel);
  const cleanedText = cleanJsonString(responseText);

  try {
    const parsed = JSON.parse(cleanedText) as GeminiScriptResponse;
    // Replace injected placeholders if model didn't do it fully, but typically it will respect the format
    return parsed;
  } catch (e) {
    console.error('Failed to parse Gemini script generation response:', cleanedText, e);
    throw new Error('Failed to parse generated script. Please try again.');
  }
}

export async function enhancePrompt(
  apiKey: string,
  rawPrompt: string,
  selectedModel?: string
): Promise<string> {
  const systemPrompt = `You are an AI research visualization consultant. Your job is to take a brief, simple figure description and expand it into a highly detailed, descriptive scientific visual prompt.
Specify academic details (e.g., data distributions, types of axes, markers, legends, color scales, label names) to make the plot look extremely professional, clean, and publication-ready.
Do NOT include preamble or explanation. Return ONLY the enhanced description as a concise paragraph of 2-3 sentences.`;

  const userMessage = `Optimize this simple visualization request: "${rawPrompt}"`;
  
  try {
    const responseText = await askGemini(apiKey, systemPrompt, userMessage, selectedModel);
    return responseText.trim();
  } catch (err) {
    console.error('Failed to enhance prompt:', err);
    throw err;
  }
}

export async function refinePythonScript(
  apiKey: string,
  previousScript: string,
  refinementRequest: string,
  selectedModel?: string
): Promise<GeminiScriptResponse> {
  const systemPrompt = `You are an expert Python scientific visualization assistant. Your task is to modify an existing Matplotlib script based on the user's refinement request.

You must output a JSON object containing:
1. "script": The updated, complete Python code. The code must save the figure to "__OUTPUT_PATH__" just like the original script.
2. "explanation": A brief, one-sentence description of the modifications made.
3. "libraries_required": Any new python libraries introduced (as an array of strings).

Do NOT change any data values unless explicitly requested by the user. Ensure you maintain the correct font size, dimensions, and DPI specifications from the previous script.

Output ONLY valid JSON. No markdown code blocks, no preamble.`;

  const userMessage = `
PREVIOUS SCRIPT:
\`\`\`python
${previousScript}
\`\`\`

REFINEMENT REQUEST:
"${refinementRequest}"
`;

  const responseText = await askGemini(apiKey, systemPrompt, userMessage, selectedModel);
  const cleanedText = cleanJsonString(responseText);

  try {
    return JSON.parse(cleanedText) as GeminiScriptResponse;
  } catch (e) {
    console.error('Failed to parse Gemini script refinement response:', cleanedText, e);
    throw new Error('Failed to refine script. Please try again.');
  }
}

export interface PaperFigureSuggestionResponse {
  analysis: string;
  suggestions: Array<{
    title: string;
    type: string;
    description: string;
    suggested_prompt: string;
  }>;
}

export async function getPaperFigureSuggestions(
  apiKey: string,
  paperConcept: string,
  selectedModel?: string
): Promise<PaperFigureSuggestionResponse> {
  const systemPrompt = `You are an expert scientific visualization consultant. The user will provide a concept, abstract, draft, or description of a research paper. Your job is to analyze their research and suggest exactly which figures, plots, or diagrams are needed to make the paper highly impactful. Suggest between 2 to 4 distinct figures.

You MUST return a valid JSON object with this exact structure:
{
  "analysis": "A brief analysis of the research and its key visual communication needs.",
  "suggestions": [
    {
      "title": "Figure Title",
      "type": "bar_chart | line_graph | scatter_plot | heatmap | confusion_matrix | architecture_diagram | box_plot | violin_plot | network_graph | venn_diagram | table | custom",
      "description": "Why this figure is important and what it illustrates.",
      "suggested_prompt": "A highly detailed, publication-ready figure prompt that can be fed into a scientific figure generator (e.g. 'A line plot comparing validation loss and accuracy across 100 epochs for ResNet-50 vs MobileNet...')"
    }
  ]
}

IMPORTANT: Return ONLY valid JSON. No markdown backticks (such as \`\`\`json), no explanation, no preamble. Just raw JSON string.`;

  const responseText = await askGemini(apiKey, systemPrompt, paperConcept, selectedModel);
  const cleanedText = cleanJsonString(responseText);

  try {
    return JSON.parse(cleanedText) as PaperFigureSuggestionResponse;
  } catch (e) {
    console.error('Failed to parse Gemini paper suggestions response:', cleanedText, e);
    throw new Error('Failed to analyze paper and suggest figures. Please try again.');
  }
}

export interface MarketNoveltyResponse {
  literature_analysis: string;
  identified_gaps: string[];
  novelty_angle: string;
}

export interface PaperElement {
  type: 'title_block' | 'abstract' | 'heading' | 'paragraph' | 'table' | 'figure' | 'references';
  text?: string;
  level?: number;
  title?: string;
  authors?: Array<{ name: string; affiliation: string; email: string }>;
  caption?: string;
  headers?: string[];
  rows?: string[][];
  figureType?: 'flowchart' | 'architecture' | 'bar_chart' | 'line_chart';
  figureData?: any;
  items?: string[];
}

export interface PaperPage {
  pageNumber: number;
  layout: 'single-column' | 'two-column';
  elements: PaperElement[];
}

export interface PaperDraftResponse {
  title: string;
  venue: string;
  pages: PaperPage[];
}

export async function getMarketNoveltyGaps(
  apiKey: string,
  concept: string,
  venue: string,
  selectedModel?: string
): Promise<MarketNoveltyResponse> {
  const systemPrompt = `You are a senior academic research advisor and literature reviewer.
The user will provide a research idea or paper concept, and the target publication venue.
Your job is to analyze the research field, find gaps in the current literature, identify where this concept hasn't been fully explored or published, and formulate a clear novelty angle.

You MUST return a valid JSON object with this exact structure:
{
  "literature_analysis": "A concise overview of the current literature in this specific field, identifying the state-of-the-art and what is missing.",
  "identified_gaps": [
    "Literature Gap 1: Specific limitation, unexplored parameter, or missing combination in existing works.",
    "Literature Gap 2: Another distinct gap in terms of methodology, data, or application.",
    "Literature Gap 3: A third gap relating to evaluation, scalability, or generalizability."
  ],
  "novelty_angle": "The core novelty of the user's proposed concept, explaining how it fills the identified gaps and what makes it publishable at the target venue."
}

Target Venue: ${venue}

CRITICAL: Do NOT use LaTeX backslash commands (e.g. do NOT write \\alpha, \\beta, \\mathcal, \\sum). Instead, write them out as words (alpha, beta) or use standard unicode math characters (α, β, ∑). Do not output raw single backslashes in any text or math equations.

Return ONLY valid JSON. No markdown wrappers, no explanations, no preamble. Just raw JSON string.`;

  const responseText = await askGemini(apiKey, systemPrompt, concept, selectedModel);
  const cleanedText = cleanJsonString(responseText);

  try {
    return JSON.parse(cleanedText) as MarketNoveltyResponse;
  } catch (e) {
    console.error('Failed to parse Gemini market gaps response:', cleanedText, e);
    throw new Error('Failed to analyze literature gaps. Please try again.');
  }
}

export async function generatePaperDraft(
  apiKey: string,
  concept: string,
  gaps: string[],
  venue: string,
  selectedModel?: string,
  onProgress?: (message: string) => void
): Promise<PaperDraftResponse> {
  const log = (msg: string) => {
    if (onProgress) onProgress(msg);
    console.log(msg);
  };

  const isLlama = selectedModel === 'llama3.2' || selectedModel === 'Llama 3.2 (3B)';
  const sizeInstructions1 = isLlama
    ? "Write a complete, structured, and concise Introduction section (spanning approximately 600-800 words total). Do not write a 2500-word section."
    : "To target a combined paper length of over 7000 words, write an extremely comprehensive, long, and detailed Introduction section (A. Background & Context, B. Motivation, C. Core Contributions, D. Paper Outline) spanning at least 2500 words.";

  const sizeInstructions2 = isLlama
    ? "Write a complete, structured, and concise Related Work and Proposed Methodology section (spanning approximately 600-800 words total). Do not write a 2500-word section."
    : "To target a combined paper length of over 7000 words, write extremely detailed, long, and comprehensive literature review and methodology sections spanning at least 2500 words. Describe each component, its mathematical definition, and logic in depth.";

  const sizeInstructions4 = isLlama
    ? "Write a complete, structured, and concise Experimental Evaluation, Discussion, and Conclusion section (spanning approximately 600-800 words total). Do not write a 2500-word section."
    : "To target a combined paper length of over 7000 words, write extremely detailed, long, and comprehensive experiments, discussion, and conclusion sections spanning at least 2500 words.";

  log(`[Compiler] Initializing parallel agent-based academic generation pipeline...`);
  log(`[Compiler] Spawned Agent 1: Figures Generator Agent`);
  log(`[Compiler] Spawned Agent 2: Title, Abstract, and Introduction Text Agent`);
  log(`[Compiler] Spawned Agent 3: Related Work and Methodology Text Agent`);
  log(`[Compiler] Spawned Agent 4: Experiments, Discussion, and Conclusion Text Agent`);

  // Prompt for Agent 1 (Figures)
  const systemPromptFigures = `You are an expert scientific visualization assistant. Your task is to generate 4 distinct, highly detailed, and professional academic figures representing the proposed research paper based on the research concept and identified gaps.
  
  You MUST return a valid JSON object matching this exact structure:
  {
    "figures": [
      {
        "type": "figure",
        "figureType": "flowchart",
        "caption": "Figure 1: Flowchart of the proposed reputation-weighted trust scoring pipeline.",
        "figureData": {
          "layers": [ { "name": "Stage A" }, { "name": "Stage B" } ],
          "connections": [ { "from": "Stage A", "to": "Stage B" } ]
        }
      },
      {
        "type": "figure",
        "figureType": "architecture",
        "caption": "Figure 2: System architecture of the Zero-Trust Web3 identity scoring framework.",
        "figureData": {
          "layers": [ { "name": "Layer 1", "color": "blue" }, { "name": "Layer 2", "color": "emerald" } ],
          "connections": [ { "from": "Layer 1", "to": "Layer 2" } ]
        }
      },
      {
        "type": "figure",
        "figureType": "bar_chart",
        "caption": "Figure 3: Comparative performance analysis against baseline Sybil detection algorithms.",
        "figureData": {
          "labels": [ "Baseline A", "Baseline B", "Proposed" ],
          "values": [ 72.5, 84.1, 95.8 ]
        }
      },
      {
        "type": "figure",
        "figureType": "line_chart",
        "caption": "Figure 4: Trust score convergence and stability over 100 on-chain epochs.",
        "figureData": {
          "datasets": [
            {
              "label": "Proposed Model",
              "color": "blue",
              "data": [ [ 0, 10 ], [ 20, 45 ], [ 40, 78 ], [ 60, 92 ], [ 80, 97 ], [ 100, 99 ] ]
            },
            {
              "label": "Standard Model",
              "color": "slate",
              "data": [ [ 0, 10 ], [ 20, 30 ], [ 40, 52 ], [ 60, 68 ], [ 80, 74 ], [ 100, 76 ] ]
            }
          ],
          "xAxis": "Training Epochs",
          "yAxis": "Trust Accuracy (%)"
        }
      }
    ]
  }

  For flowchart layers: make them represent a 3-4 stage sequence matching the concept.
  For architecture layers: represent a 3-4 layer hierarchy matching the concept.
  For bar chart and line chart: generate realistic numerical data reflecting high performance of the proposed model.

  CRITICAL: Do NOT use LaTeX backslash commands. Output ONLY valid JSON. No markdown wrappers.`;

  // Prompt for Agent 2 (Part 1 Text - Intro)
  const systemPrompt1 = `You are an elite scientific writer. Your task is to generate Part 1 of a publication-ready academic paper draft structured for the target publication venue (${venue}).
  Write high-quality, professional, academic text using formal terminology.
  
  Part 1 MUST contain:
  - Paper title
  - Abstract block (thorough, 150-250 words)
  - Section 1: Introduction (introducing the research domain, context, contributions, and scope)
  
  Each page must be densely filled with detailed academic paragraphs (at least 6-8 sentences per paragraph).
  ${sizeInstructions1}
  
  Determine if the target venue (${venue}) standard layout uses two columns (such as IEEE, ACM, NeurIPS, CVPR, ICML, ICLR, ICCV, ECCV). If it does, set the layout of the pages to "two-column". Otherwise, use "single-column".
  
  For author name block: leave names, affiliations, and emails blank or as generic brackets placeholders (e.g., "[Author Name 1]", "[Affiliation 1]", "[Email 1]").
  
  You MUST return a valid JSON object matching this exact structure:
  {
    "title": "Compelling Title",
    "venue": "${venue}",
    "pages": [
      {
        "pageNumber": 1,
        "layout": "two-column" | "single-column",
        "elements": [
          { "type": "title_block", "title": "Compelling Academic Title", "authors": [ { "name": "[Author Name 1]", "affiliation": "[Affiliation 1]", "email": "[Email 1]" }, { "name": "[Author Name 2]", "affiliation": "[Affiliation 2]", "email": "[Email 2]" } ] },
          { "type": "abstract", "text": "Concise abstract summarizing background, method, results..." },
          { "type": "heading", "level": 1, "text": "1. Introduction" },
          { "type": "paragraph", "text": "A detailed, professional paragraph introducing the research domain..." }
        ]
      }
    ]
  }
  
  CRITICAL: Do NOT use LaTeX backslash commands. Return ONLY valid JSON.`;

  // Prompt for Agent 3 (Part 2 Text - Methodology)
  const systemPrompt2 = `You are an elite scientific writer. Your task is to generate Part 2 of the academic paper draft structured for the target publication venue (${venue}).
  Write high-quality, professional, academic text using formal terminology.
  
  Part 2 MUST contain:
  - Section 2: Related Work (thorough overview of literature, comparison table/concept list, gaps addressed)
  - Section 3: Proposed Methodology (system overview, core design principles, component details, mathematical formulation, algorithm, and complexity analysis)
  
  ${sizeInstructions2}
  
  Set the page layout to "two-column" if target venue (${venue}) standard uses columns, else "single-column". Start pageNumber from 2.
  
  Do NOT generate figure elements. They will be dynamically injected in the next step.
  
  You MUST return a valid JSON object matching this exact structure:
  {
    "pages": [
      {
        "pageNumber": 2,
        "layout": "two-column" | "single-column",
        "elements": [
          { "type": "heading", "level": 1, "text": "2. Related Work" },
          { "type": "paragraph", "text": "A detailed paragraph..." }
        ]
      }
    ]
  }
  
  CRITICAL: Do NOT use LaTeX backslash commands. Return ONLY valid JSON.`;

  // Prompt for Agent 4 (Part 3 Text - Experiments/Discussion/Conclusion/References)
  const systemPrompt4 = `You are an elite scientific writer. Your task is to generate Part 3 of the academic paper draft structured for the target publication venue (${venue}).
  Write high-quality, professional, academic text using formal terminology.
  
  Part 3 MUST contain:
  - Section 4: Experimental Evaluation (experimental setup, datasets, baselines, quantitative performance results, ablation studies, and parameter sensitivity)
  - At least 2-3 detailed tables (using "type": "table" with Booktabs style) representing evaluation parameters, results, and metric comparisons.
  - Section 5: Discussion & Limitations (implications, limitations, scalability)
  - Section 6: Conclusion and Future Work
  - Section 7: References (At least 20 numbered citations [1] to [20] containing authors, title, venue, year)
  
  ${sizeInstructions4}
  
  Set the page layout to "two-column" if target venue (${venue}) standard uses columns, else "single-column". Start pageNumber from 3.
  
  Do NOT generate figure elements. They will be dynamically injected in the next step.
  
  You MUST return a valid JSON object matching this exact structure:
  {
    "pages": [
      {
        "pageNumber": 3,
        "layout": "two-column" | "single-column",
        "elements": [
          { "type": "heading", "level": 1, "text": "4. Experimental Evaluation" },
          { "type": "paragraph", "text": "A detailed paragraph..." }
        ]
      }
    ]
  }
  
  CRITICAL: Do NOT use LaTeX backslash commands. Return ONLY valid JSON.`;

  const userMessageFigures = `Research Concept: "${concept}"\nIdentified Literature Gaps:\n${gaps.map((g, i) => `${i+1}. ${g}`).join('\n')}`;
  const userMessage1 = `Research Concept: "${concept}"\nIdentified Literature Gaps:\n${gaps.map((g, i) => `${i+1}. ${g}`).join('\n')}`;
  const userMessage2 = `Research Concept: "${concept}"\nIdentified Literature Gaps:\n${gaps.map((g, i) => `${i+1}. ${g}`).join('\n')}`;
  const userMessage4 = `Research Concept: "${concept}"\nIdentified Literature Gaps:\n${gaps.map((g, i) => `${i+1}. ${g}`).join('\n')}`;

  try {
    const [res1, res2, res3, res4] = await Promise.all([
      askGemini(apiKey, systemPromptFigures, userMessageFigures, selectedModel)
        .then(r => {
          log(`[Agent 1] Successfully generated scientific figure data.`);
          return JSON.parse(cleanJsonString(r));
        }),
      askGemini(apiKey, systemPrompt1, userMessage1, selectedModel)
        .then(r => {
          log(`[Agent 2] Compiled Title, Abstract, and Introduction text.`);
          return JSON.parse(cleanJsonString(r));
        }),
      askGemini(apiKey, systemPrompt2, userMessage2, selectedModel)
        .then(r => {
          log(`[Agent 3] Compiled Related Work and Proposed Methodology text.`);
          return JSON.parse(cleanJsonString(r));
        }),
      askGemini(apiKey, systemPrompt4, userMessage4, selectedModel)
        .then(r => {
          log(`[Agent 4] Compiled Experimental Evaluation, Discussion, and References.`);
          return JSON.parse(cleanJsonString(r));
        })
    ]);

    const figures = (res1.figures || []) as PaperElement[];
    const part1 = res2 as PaperDraftResponse;
    const part2 = res3 as { pages: PaperPage[] };
    const part4 = res4 as { pages: PaperPage[] };

    log(`[Compiler] Splitting and distributing 4 generated figures...`);
    const part2Figs = figures.filter(f => f.figureType === 'flowchart' || f.figureType === 'architecture');
    const part4Figs = figures.filter(f => f.figureType === 'bar_chart' || f.figureType === 'line_chart');

    const injectFigures = (pagesList: PaperPage[], figsList: PaperElement[]) => {
      if (pagesList.length === 0 || figsList.length === 0) return;
      if (pagesList.length === 1) {
        pagesList[0].elements.push(...figsList);
      } else {
        const figsPerPage = Math.ceil(figsList.length / pagesList.length);
        figsList.forEach((fig, idx) => {
          const pageIdx = Math.min(Math.floor(idx / figsPerPage), pagesList.length - 1);
          pagesList[pageIdx].elements.push(fig);
        });
      }
    };

    injectFigures(part2.pages, part2Figs);
    injectFigures(part4.pages, part4Figs);

    log(`[Compiler] Assembling complete paper manuscript...`);
    const finalPages = [...part1.pages, ...part2.pages, ...part4.pages];

    finalPages.forEach((p, idx) => {
      p.pageNumber = idx + 1;
    });

    log(`[Compiler] Re-assembled document layout. Total compiled pages: ${finalPages.length}.`);

    return {
      title: part1.title,
      venue: part1.venue,
      pages: finalPages
    };
  } catch (err: any) {
    console.error('Failed to generate paper draft concurrently:', err);
    throw err;
  }
}

export async function refinePaperDraft(
  apiKey: string,
  previousDraft: PaperDraftResponse,
  refinementRequest: string,
  selectedModel?: string
): Promise<PaperDraftResponse> {
  const systemPrompt = `You are an elite scientific writer and editor. Your task is to modify an existing, structured academic paper draft based on the user's refinement request.
The paper is structured with pages, where each page has a pageNumber, a layout (single-column or two-column), and an array of elements. There is no strict page limit, and pages flow dynamically.

You MUST return the complete, updated paper draft matching the exact same JSON schema.
Ensure that:
1. You apply the user's requested changes accurately (e.g. changing sections, text, figures, tables, adding elements, etc.).
2. Do not enforce any strict page budget. Let the pages grow or shrink dynamically as needed to fit the updated content.
3. Maintain the appropriate section and paragraph detail, keeping structure consistent with the target venue format.
4. Maintain the professional, publication-grade academic language.
5. You keep the author, affiliation, and email fields blank/placeholders unless explicitly asked to modify them.
6. Do NOT use LaTeX backslash commands (e.g. do NOT write \\alpha, \\beta). Instead, write them out as words or use standard unicode math characters.
7. The output is ONLY a valid JSON object. Do not include any markdown wrappers (like \`\`\`json), no preamble, no explanations. Just raw JSON string.`;

  const userMessage = `
PREVIOUS PAPER DRAFT JSON:
${JSON.stringify(previousDraft, null, 2)}

REFINEMENT REQUEST:
"${refinementRequest}"
`;

  const responseText = await askGemini(apiKey, systemPrompt, userMessage, selectedModel);
  const cleanedText = cleanJsonString(responseText);

  try {
    return JSON.parse(cleanedText) as PaperDraftResponse;
  } catch (e) {
    console.error('Failed to parse Gemini paper refinement response:', cleanedText, e);
    throw new Error('Failed to refine paper draft. Please try again.');
  }
}
