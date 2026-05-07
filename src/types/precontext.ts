import type { GuardrailCategory } from './guardrails';

export interface BoundingBox {
  top_left: { x: number; y: number };
  top_right: { x: number; y: number };
  bottom_right: { x: number; y: number };
  bottom_left: { x: number; y: number };
  width: number;
  height: number;
}

export interface OCRWord {
  text: string;
  bounds: BoundingBox;
  confidence: number;
}

export interface OCRLine {
  text: string;
  bounds: BoundingBox;
  average_confidence: number;
  words: OCRWord[];
}

export interface OCRSection {
  text: string;
  lines: OCRLine[];
}

export interface OCRResult {
  extracted_text: string;
  sections: OCRSection[];
  width: number;
  height: number;
}

export interface STTChunk {
  timestamp: [number, number];
  text: string;
}

export interface STTResult {
  text: string;
  chunks: STTChunk[];
}

// Structured output shape for simple STT schemas from docs.
export interface STTStructuredObject {
  text: string;
}

// Structured output shape for audio translation schema from STT docs.
export interface STTAudioTranslationStructuredObject {
  translated_text: string;
  original_language_code: string;
  translated_language_code: string;
}

export interface SpeakerSegment {
  start: number;
  end: number;
  id: string;
}

export interface STTDiarizationResult {
  text?: string;
  full_text?: string;
  speakers?: SpeakerSegment[];
  chunks?: Array<{
    speaker_id: string;
    text: string;
    start_time: number;
    end_time: number;
    sentiment?: 'positive' | 'negative' | 'neutral';
  }>;
  number_of_speakers?: number;
}

// Structured output shape for diarization schema from docs.
export interface STTDiarizationStructuredObject {
  full_text: string;
  chunks: Array<{
    speaker_id: string;
    text: string;
    start_time: number;
    end_time: number;
  }>;
  number_of_speakers: number;
}

// Structured output shape for sentiment-by-speaker schema from docs.
export interface STTSpeakerSentimentStructuredObject {
  full_text: string;
  chunks: Array<{
    speaker_id: string;
    text: string;
    sentiment: 'positive' | 'negative' | 'neutral';
    start_time: number;
    end_time: number;
  }>;
  number_of_speakers: number;
}

export interface ObjectDetectionItem {
  label: string;
  confidence?: number;
  bounds: BoundingBox;
  segmentation_mask?: Array<{ x: number; y: number }>;
}

// Represents a structured-output object item from docs examples.
export interface ObjectDetectionSchemaObjectItem {
  name: string;
  top_left_x: number;
  top_left_y: number;
  bottom_right_x: number;
  bottom_right_y: number;
}

// Represents OCR/text boxes returned alongside object schema extraction.
export interface ObjectDetectionSchemaTextItem {
  text: string;
  top_left_x: number;
  top_left_y: number;
  bottom_right_x: number;
  bottom_right_y: number;
}

export interface ObjectDetectionSchemaObject {
  objects: ObjectDetectionSchemaObjectItem[];
  texts: ObjectDetectionSchemaTextItem[];
}

export interface ObjectDetectionResult {
  detected_objects?: ObjectDetectionItem[];
  objects?: ObjectDetectionItem[];
  gui_elements?: GUIElement[];
}

export interface GUIElement {
  type: string;
  label?: string;
  bounds: BoundingBox;
  confidence?: number;
  interactivity?: boolean;
  interactive?: boolean;
  content?: string;
  top_left_x?: number;
  top_left_y?: number;
  bottom_right_x?: number;
  bottom_right_y?: number;
}

// Represents a structured-output GUI element item from docs examples.
export interface GUIDetectionSchemaElement {
  type: string;
  label?: string;
  top_left_x: number;
  top_left_y: number;
  bottom_right_x: number;
  bottom_right_y: number;
  interactive?: boolean;
}

// Form-filling structured output from docs examples.
export interface GUIFormSchemaElement {
  text_input_title: string;
  top_left_x: number;
  top_left_y: number;
  bottom_right_x: number;
  bottom_right_y: number;
}

export interface GUIDetectionSchemaObject {
  elements?: GUIDetectionSchemaElement[];
  gui_elements?: GUIFormSchemaElement[];
}

export interface GUIDetectionResult {
  annotated_image?: string;
  gui_elements?: GUIElement[];
  elements?: GUIElement[];
}

export interface TranslationResult {
  translated_text: string;
  source_language: string;
  target_language: string;
  batch_size?: number;
}

// Structured output shape for basic text translation from docs.
export interface TranslationStructuredObject {
  translated_text: string;
  translated_text_iso_code: string;
  original_text_iso_code: string;
}

export interface WebSearchResult {
  title: string;
  url: string;
  snippet?: string;
  description?: string;
  content?: string | null;
}

// Raw run-task result from <task>web_search</task>
export type WebSearchRunTaskResult = WebSearchResult[];

export interface WebSearchPrecontextResult {
  results?: WebSearchResult[];
  query?: string;
}

// Some responses expose a direct array while others wrap with results/query.
export type WebSearchResultPayload = WebSearchPrecontextResult | WebSearchRunTaskResult;

export interface ScraperResult {
  url?: string;
  data?: Record<string, unknown>;
  status?: number;
  scraped_content?: Record<string, unknown>;
  scraped_elements?: Array<{
    selector: string;
    key?: string;
    results: Array<{
      html?: string;
      text?: string;
      attributes?: Array<{ name: string; value: string }>;
    }>;
  }>;
}

// Raw run-task result from <task>scraper</task> can vary by target page/schema.
export type ScraperRunTaskResult = Record<string, unknown>;

export interface CodeSandboxResult {
  stdout?: string;
  stderr?: string;
  exit_code?: number;
  execution_time_ms?: number;
  code_script?: string;
  language?: 'python' | 'typescript' | string;
  output?: string;
  is_action_tool?: boolean;
}

// Common structured schema examples in code sandboxing docs.
export interface CodeSandboxFactorialStructuredObject {
  fractional: number;
}

export interface CodeSandboxCountingStructuredObject {
  answer: number;
}

export interface GuardrailViolation {
  category: GuardrailCategory;
  severity: 'low' | 'medium' | 'high';
  description: string;
}

export interface GuardrailsResult {
  flagged: boolean;
  violations: GuardrailViolation[];
  outcome?: `safe` | `unsafe ${string}`;
}

export type PrecontextItem =
  | { name: 'ocr'; result: OCRResult }
  | { name: 'stt'; result: STTResult }
  | { name: 'stt_diarization'; result: STTDiarizationResult }
  | { name: 'object_detection'; result: ObjectDetectionResult }
  | { name: 'gui_detection'; result: GUIDetectionResult }
  | { name: 'translate'; result: TranslationResult }
  | { name: 'web_search'; result: WebSearchResultPayload }
  | { name: 'scraper'; result: ScraperResult }
  | { name: 'web_extract'; result: ScraperResult }
  | { name: 'code_sandbox'; result: CodeSandboxResult }
  | { name: 'code_execute'; result: CodeSandboxResult }
  | { name: 'guardrails'; result: GuardrailsResult };

export type PrecontextName = PrecontextItem['name'];

export type PrecontextResultByName<T extends PrecontextName> = Extract<
  PrecontextItem,
  { name: T }
>['result'];
