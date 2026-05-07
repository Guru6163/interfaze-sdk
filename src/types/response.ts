import type { ChatCompletion } from 'openai/resources';
import type {
  CodeSandboxCountingStructuredObject,
  CodeSandboxFactorialStructuredObject,
  CodeSandboxResult,
  GUIDetectionResult,
  GUIDetectionSchemaObject,
  ObjectDetectionResult,
  ObjectDetectionSchemaObject,
  PrecontextItem,
  ScraperResult,
  ScraperRunTaskResult,
  STTAudioTranslationStructuredObject,
  STTDiarizationResult,
  STTDiarizationStructuredObject,
  STTResult,
  STTSpeakerSentimentStructuredObject,
  STTStructuredObject,
  TranslationResult,
  TranslationStructuredObject,
  WebSearchResult,
  WebSearchRunTaskResult
} from './precontext';
import type { InterfazeReasoningEffort } from './docs';
import type { RunTaskResponse, TaskName, TaskToPrecontextName } from './tasks';

export interface InterfazeCompletion extends ChatCompletion {
  precontext?: PrecontextItem[];
  reasoning?: string;
  reasoning_effort?: InterfazeReasoningEffort;
}

export interface InterfazeUsage {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
}

export interface InterfazeBodyUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
}

export interface InterfazeResponseEnvelope {
  id: string;
  modelId?: string;
  body?: InterfazeCompletion & {
    usage?: InterfazeBodyUsage;
    vcache?: boolean;
  };
}

export interface InterfazeStructuredOutputResponse<TObject = unknown> {
  object: TObject;
  response?: InterfazeResponseEnvelope;
  finishReason?: string;
  usage?: InterfazeUsage;
}

export interface InterfazeStreamDeltaChunk {
  choices: Array<{
    delta?: {
      content?: string | null;
    };
  }>;
}

export type InterfazeRunTaskStructuredOutput<
  TTask extends TaskName,
  TResult
> = InterfazeStructuredOutputResponse<RunTaskResponse<TResult, TaskToPrecontextName<TTask>>>;

export type InterfazeObjectDetectionStructuredOutput =
  InterfazeStructuredOutputResponse<ObjectDetectionSchemaObject>;

export type InterfazeObjectDetectionRunTaskOutput =
  InterfazeStructuredOutputResponse<RunTaskResponse<ObjectDetectionResult, 'object_detection'>>;

export type InterfazeGUIDetectionStructuredOutput =
  InterfazeStructuredOutputResponse<GUIDetectionSchemaObject>;

export type InterfazeGUIDetectionRunTaskOutput =
  InterfazeStructuredOutputResponse<RunTaskResponse<GUIDetectionResult, 'gui_detection'>>;

export type InterfazeWebSearchStructuredOutput<TObject = unknown> =
  InterfazeStructuredOutputResponse<TObject>;

export type InterfazeWebSearchRunTaskOutput =
  InterfazeStructuredOutputResponse<RunTaskResponse<WebSearchRunTaskResult, 'web_search'>>;

export type InterfazeWebSearchPrecontextOutput =
  InterfazeStructuredOutputResponse<{
    results: WebSearchResult[];
    query?: string;
  }>;

export type InterfazeScraperStructuredOutput<TObject = unknown> =
  InterfazeStructuredOutputResponse<TObject>;

export type InterfazeScraperRunTaskOutput =
  InterfazeStructuredOutputResponse<RunTaskResponse<ScraperRunTaskResult, 'scraper'>>;

export type InterfazeScraperPrecontextOutput =
  InterfazeStructuredOutputResponse<ScraperResult>;

export type InterfazeSTTStructuredOutput =
  InterfazeStructuredOutputResponse<STTStructuredObject>;

export type InterfazeSTTRunTaskOutput =
  InterfazeStructuredOutputResponse<RunTaskResponse<STTResult, 'speech_to_text'>>;

export type InterfazeSTTAudioTranslationStructuredOutput =
  InterfazeStructuredOutputResponse<STTAudioTranslationStructuredObject>;

export type InterfazeSTTDiarizationStructuredOutput =
  InterfazeStructuredOutputResponse<STTDiarizationStructuredObject>;

export type InterfazeSTTSpeakerSentimentStructuredOutput =
  InterfazeStructuredOutputResponse<STTSpeakerSentimentStructuredObject>;

export type InterfazeSTTDiarizationRunTaskOutput =
  InterfazeStructuredOutputResponse<RunTaskResponse<STTDiarizationResult, 'speech_to_text'>>;

export type InterfazeTranslationStructuredOutput =
  InterfazeStructuredOutputResponse<TranslationStructuredObject>;

export type InterfazeTranslationRunTaskOutput =
  InterfazeStructuredOutputResponse<RunTaskResponse<TranslationResult, 'translate'>>;

export type InterfazeCodeSandboxStructuredOutput<TObject = unknown> =
  InterfazeStructuredOutputResponse<TObject>;

export type InterfazeCodeSandboxFactorialStructuredOutput =
  InterfazeStructuredOutputResponse<CodeSandboxFactorialStructuredObject>;

export type InterfazeCodeSandboxCountingStructuredOutput =
  InterfazeStructuredOutputResponse<CodeSandboxCountingStructuredObject>;

export type InterfazeCodeSandboxPrecontextOutput =
  InterfazeStructuredOutputResponse<CodeSandboxResult>;

export function getPrecontext(response: InterfazeCompletion): PrecontextItem[] {
  return response.precontext ?? [];
}

export function getPrecontextByName<T extends PrecontextItem['name']>(
  response: InterfazeCompletion,
  name: T
): Extract<PrecontextItem, { name: T }> | undefined {
  return (response.precontext ?? []).find(
    (p): p is Extract<PrecontextItem, { name: T }> => p.name === name
  );
}
