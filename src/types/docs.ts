import type { ChatCompletionContentPart } from 'openai/resources/chat/completions';
import type { GuardrailCategory } from './guardrails';
import type { TaskName } from './tasks';

export type InterfazeDocsGetStartedSection = 'introduction';
export type InterfazeDocsExampleSection =
  | 'ocr'
  | 'object_detection'
  | 'gui_detection'
  | 'web_search'
  | 'web_scraping'
  | 'speech_to_text'
  | 'speaker_diarization'
  | 'translation'
  | 'code_sandboxing'
  | 'guardrails';
export type InterfazeDocsConceptSection =
  | 'precontext'
  | 'run_tasks'
  | 'structured_outputs'
  | 'reasoning'
  | 'streaming'
  | 'function_calling'
  | 'handling_files';
export type InterfazeDocsResourceSection =
  | 'lowering_costs'
  | 'limits'
  | 'security'
  | 'supported_languages'
  | 'faqs';
export type InterfazeDocsProjectSection = 'interfaze_as_tools' | 'postgres_llm';
export type InterfazeDocsIntegrationSection =
  | 'openai_sdk'
  | 'vercel_ai_sdk'
  | 'langchain_sdk'
  | 'n8n_integration';

export interface InterfazeDocsSiteMap {
  getStarted: InterfazeDocsGetStartedSection[];
  examples: InterfazeDocsExampleSection[];
  concepts: InterfazeDocsConceptSection[];
  resources: InterfazeDocsResourceSection[];
  projects: InterfazeDocsProjectSection[];
  integrations: InterfazeDocsIntegrationSection[];
}

export type InterfazeModel = 'interfaze-beta' | (string & {});
export type InterfazeReasoningEffort = 'low' | 'medium' | 'high';

export interface InterfazeModelSpecs {
  contextWindowTokens: 1_000_000;
  maxOutputTokens: 32_000;
  inputModalities: Array<'text' | 'images' | 'audio' | 'file' | 'video'>;
  reasoningAvailable: true;
  reasoningDefaultEnabled: false;
}

export interface InterfazeFileSizeLimits {
  urlInPromptMb: 80;
  base64Mb: 20;
  binaryFileObjectMb: 20;
}

export type InterfazeFileInput =
  | { type: 'url'; url: string }
  | { type: 'base64'; filename: string; mimeType: string; data: string }
  | { type: 'binary'; filename: string; blob: Blob | Buffer | ArrayBuffer };

export interface InterfazeStreamHeaders {
  'x-show-additional-info'?: 'true' | 'false';
}

export interface InterfazeReasoningRequestOptions {
  reasoning_effort?: InterfazeReasoningEffort;
}

export interface InterfazeStreamingRequestOptions {
  stream?: boolean;
  headers?: InterfazeStreamHeaders;
}

export interface InterfazePrecontextStreamEnvelope {
  raw: string;
  openTag: '<precontext>';
  closeTag: '</precontext>';
}

export interface InterfazeTaskTag {
  tag: `<task>${TaskName}</task>`;
  task: TaskName;
}

export interface InterfazeGuardTag {
  tag: `<guard>${string}</guard>`;
  categories: GuardrailCategory[];
}

export interface InterfazeGuardrailsResponse {
  raw: string; // e.g. "unsafe S4" or "safe"
  safe: boolean;
  matchedCategories: GuardrailCategory[];
}

export interface InterfazeReasoningStreamChunk {
  raw: string;
  isThinkChunk: boolean;
}

export interface InterfazeReasoningStreamEnvelope {
  openTag: '<think>';
  closeTag: '</think>';
  chunks: string[];
}

export interface InterfazeRunTaskRules {
  oneTaskPerRequest: true;
  requiresTaskTag: true;
  prefersAnySchema: true;
  nonEmptySchemaDisablesRunTask: true;
}

export interface InterfazeFunctionToolSchema {
  type: 'function';
  function: {
    name: string;
    description?: string;
    parameters: Record<string, unknown>;
  };
}

export type InterfazeFunctionToolChoice = 'auto' | 'none' | 'required';

export interface InterfazeToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface InterfazeToolResultMessage {
  role: 'tool';
  tool_call_id: string;
  content: string;
}

export interface InterfazeResourcesLink {
  label: string;
  href: string;
}

export interface InterfazeLimits {
  contextWindowTokens: number;
  maxOutputTokens: number;
  maxFileUrlMb: number;
  maxFileBase64Mb: number;
  maxFileBinaryMb: number;
  runTaskSingleTaskOnly: boolean;
  runTaskFixedSchemaOnly: boolean;
}

export interface InterfazeSecurityOverview {
  supportsGuardrails: boolean;
  supportsImageSafetyCodes: boolean;
  guardrailCodes: GuardrailCategory[];
}

export type InterfazeLanguageCode = string;

export interface InterfazeSupportedLanguage {
  code: InterfazeLanguageCode;
  englishName: string;
  nativeName?: string;
}

export interface InterfazeFaqItem {
  question: string;
  answer: string;
}

export const INTERFAZE_DOCS_SITEMAP: InterfazeDocsSiteMap = {
  getStarted: ['introduction'],
  examples: [
    'ocr',
    'object_detection',
    'gui_detection',
    'web_search',
    'web_scraping',
    'speech_to_text',
    'speaker_diarization',
    'translation',
    'code_sandboxing',
    'guardrails'
  ],
  concepts: [
    'precontext',
    'run_tasks',
    'structured_outputs',
    'reasoning',
    'streaming',
    'function_calling',
    'handling_files'
  ],
  resources: ['lowering_costs', 'limits', 'security', 'supported_languages', 'faqs'],
  projects: ['interfaze_as_tools', 'postgres_llm'],
  integrations: ['openai_sdk', 'vercel_ai_sdk', 'langchain_sdk', 'n8n_integration']
};

export const INTERFAZE_DEFAULT_LIMITS: InterfazeLimits = {
  contextWindowTokens: 1_000_000,
  maxOutputTokens: 32_000,
  maxFileUrlMb: 80,
  maxFileBase64Mb: 20,
  maxFileBinaryMb: 20,
  runTaskSingleTaskOnly: true,
  runTaskFixedSchemaOnly: true
};

export const INTERFAZE_DEFAULT_SECURITY_OVERVIEW: InterfazeSecurityOverview = {
  supportsGuardrails: true,
  supportsImageSafetyCodes: true,
  guardrailCodes: [
    'ALL',
    'S1',
    'S1_IMAGE',
    'S2',
    'S3',
    'S4',
    'S5',
    'S6',
    'S7',
    'S8',
    'S9',
    'S10',
    'S11',
    'S12',
    'S12_IMAGE',
    'S13',
    'S14',
    'S15_IMAGE'
  ]
};

export interface InterfazeChatMessageWithFiles {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string | ChatCompletionContentPart[];
}

export const INTERFAZE_RUN_TASK_RULES: InterfazeRunTaskRules = {
  oneTaskPerRequest: true,
  requiresTaskTag: true,
  prefersAnySchema: true,
  nonEmptySchemaDisablesRunTask: true
};
