# interfaze-types

[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)
[![npm version](https://img.shields.io/npm/v/interfaze-types.svg)](https://www.npmjs.com/package/interfaze-types)

This fixes the `@ts-expect-error precontext is not typed` issue in the official Interfaze docs.

`interfaze-types` is a production-grade TypeScript package for Interfaze AI that provides:

- Complete docs-aligned type coverage (precontext + run-tasks + structured outputs)
- A typed OpenAI-compatible client wrapper
- Utility helpers for OCR confidence and bounding boxes
- A streaming precontext parser
- A LangChain precontext extraction workaround

## Installation

```bash
npm install interfaze-types
```

## Why this package exists

Interfaze's own docs currently show:

```ts
// @ts-expect-error precontext is not typed
const precontext = response.precontext;
```

That means no autocomplete, no narrowing, and no compile-time safety around one of the most important Interfaze features.

This package fills that gap and gives fully typed access to Interfaze response surfaces end-to-end.

Reference docs: [Interfaze](https://interfaze.ai)

## Before / After

### Before (untyped)

```ts
import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: 'https://api.interfaze.ai/v1',
  apiKey: process.env.INTERFAZE_API_KEY!,
});

const response = await client.chat.completions.create({
  model: 'interfaze-beta',
  messages: [{ role: 'user', content: 'Extract ID fields' }],
});

// @ts-expect-error precontext is not typed
const precontext = response.precontext;
```

### After (fully typed)

```ts
import { InterfazeClient, getPrecontextByName } from 'interfaze-types';

const client = new InterfazeClient({ apiKey: process.env.INTERFAZE_API_KEY! });
const response = await client.complete({
  model: 'interfaze-beta',
  messages: [{ role: 'user', content: 'Extract ID fields' }],
});

const ocr = getPrecontextByName(response, 'ocr');
if (ocr) {
  console.log(ocr.result.extracted_text);
}
```

## Exported Types

### Core precontext types

- `BoundingBox`
- `OCRResult`, `OCRSection`, `OCRLine`, `OCRWord`
- `STTResult`, `STTChunk`
- `STTDiarizationResult`, `SpeakerSegment`
- `ObjectDetectionResult`, `ObjectDetectionItem`
- `GUIDetectionResult`, `GUIElement`
- `TranslationResult`
- `WebSearchPrecontextResult`, `WebSearchResult`
- `ScraperResult`
- `CodeSandboxResult`
- `GuardrailsResult`, `GuardrailViolation`
- `PrecontextItem`, `PrecontextName`, `PrecontextResultByName`
- `WebSearchResultPayload` (supports both wrapped and array-style web search payloads)

```ts
import type { PrecontextItem } from 'interfaze-types';

function handle(item: PrecontextItem) {
  if (item.name === 'ocr') {
    // item.result is OCRResult here
    console.log(item.result.width, item.result.height);
  }
}
```

### Guardrail types and helpers

- `GuardrailCategory`
- `GUARDRAIL_DESCRIPTIONS`
- `GuardrailModelResponse`
- `buildGuardSystemPrompt(categories)`
- `buildTaskSystemPrompt(task)`

```ts
import { buildGuardSystemPrompt } from 'interfaze-types';

const guardPrompt = buildGuardSystemPrompt(['S1', 'S10']);
// <guard>S1, S10</guard>
```

### Response helpers

- `InterfazeCompletion`
- `InterfazeStructuredOutputResponse<T>`
- `InterfazeRunTaskStructuredOutput<TTask, TResult>`
- `getPrecontext(response)`
- `getPrecontextByName(response, name)`

There are also docs-page-specific aliases, for example:

- `InterfazeObjectDetectionStructuredOutput`
- `InterfazeGUIDetectionStructuredOutput`
- `InterfazeWebSearchRunTaskOutput`
- `InterfazeSTTRunTaskOutput`
- `InterfazeTranslationRunTaskOutput`
- `InterfazeCodeSandboxFactorialStructuredOutput`

```ts
import { getPrecontextByName } from 'interfaze-types';

const web = getPrecontextByName(response, 'web_search');
if (web) {
  console.log(web.result.query);
}
```

## Typed client wrapper

Use `InterfazeClient` to keep OpenAI-compatible request syntax but get typed precontext on response.

```ts
import { InterfazeClient } from 'interfaze-types';

const client = new InterfazeClient({ apiKey: process.env.INTERFAZE_API_KEY! });
const response = await client.complete({
  model: 'interfaze-beta',
  messages: [{ role: 'user', content: 'Extract text from image' }],
});
```

`runTask<T>()` is included for cheap task-mode execution and returns `{ name, result }`:

```ts
const result = await client.runTask<{ translated_text: string }>(
  'translate',
  'Translate this to English.'
);
console.log(result.name); // "translate"
console.log(result.result.translated_text);
```

## Utility functions

### Confidence utilities

- `getConfidenceLevel(score)`
- `summarizeOCRConfidence(ocrResult)`
- `isAutoApprovable(ocrResult, minOverall?, maxLowConfidenceWords?)`
- `CONFIDENCE_THRESHOLDS`

```ts
import { summarizeOCRConfidence, isAutoApprovable } from 'interfaze-types';

const summary = summarizeOCRConfidence(ocr.result);
const approved = isAutoApprovable(ocr.result, 0.95, 0);
```

### Bounding box utilities

- `boundsToCSS(bounds, imageWidth, imageHeight)`
- `boundsToCanvas(bounds)`
- `pointInBounds(x, y, bounds)`
- `boundsArea(bounds)`
- `boundsIoU(a, b)`

```ts
import { boundsToCSS, boundsIoU } from 'interfaze-types';

const css = boundsToCSS(word.bounds, ocr.result.width, ocr.result.height);
const iou = boundsIoU(a.bounds, b.bounds);
```

## Streaming parser

When `x-show-additional-info: true` is enabled, Interfaze can prepend:

`<precontext>{...}</precontext>`

before the stream body. `parseStreamWithPrecontext()` extracts it safely and returns:

- `precontext`: parsed `PrecontextItem[]`
- `textStream`: the remaining streamed text chunks

```ts
import { parseStreamWithPrecontext } from 'interfaze-types';

const parsed = await parseStreamWithPrecontext(rawStream);
console.log(parsed.precontext);

for await (const chunk of parsed.textStream) {
  process.stdout.write(chunk);
}
```

## Docs metadata exports

Use built-in constants/types for docs-aligned defaults and section coverage:

- `INTERFAZE_DOCS_SITEMAP`
- `INTERFAZE_DEFAULT_LIMITS`
- `INTERFAZE_DEFAULT_SECURITY_OVERVIEW`
- `INTERFAZE_RUN_TASK_RULES`
- `InterfazeDocsSiteMap`, `InterfazeLimits`, `InterfazeSecurityOverview`
- `InterfazeReasoningRequestOptions`, `InterfazeStreamingRequestOptions`
- `InterfazeFunctionToolSchema`, `InterfazeToolCall`, `InterfazeToolResultMessage`

## LangChain workaround

LangChain often hides the raw Interfaze precontext payload. Use `InterfazePrecontextStore` from the subpath export:

```ts
import { InterfazePrecontextStore } from 'interfaze-types/langchain';
```

Attach your callback handler and store `generationInfo.precontext` per run ID for later retrieval.

## Examples

See the `examples` folder:

- `ocr-example.ts`
- `stt-example.ts`
- `batch-example.ts`
- `streaming-example.ts`

## Development

```bash
npm install
npm run typecheck
npm run build
```

## How to test this package

Use this checklist to verify both runtime behavior and type-safety after changes.

### 1) Static checks (required)

```bash
npm install
npm run typecheck
npm run build
```

Expected result:
- `typecheck` exits with no TS errors
- `build` emits `dist` JS + declaration files

### 2) Type narrowing sanity checks

Create a small local file (for example `tmp-typecheck.ts`) and run `npx tsc --noEmit tmp-typecheck.ts`.

```ts
import {
  type PrecontextItem,
  getPrecontextByName,
  InterfazeClient,
  TASK_TO_PRECONTEXT_NAME,
  TASK_TO_RUN_OUTPUT_NAME
} from 'interfaze-types';

function assertNarrowing(item: PrecontextItem) {
  if (item.name === 'ocr') {
    item.result.extracted_text; // OCRResult
  }
  if (item.name === 'translate') {
    item.result.source_language; // TranslationResult
  }
}

async function smoke(apiKey: string) {
  const client = new InterfazeClient({ apiKey });
  const res = await client.complete({
    model: 'interfaze-beta',
    messages: [{ role: 'user', content: 'Translate hello to French' }],
  });

  const tr = getPrecontextByName(res, 'translate');
  if (tr) tr.result.translated_text;

  const run = await client.runTask('speech_to_text', 'Transcribe this audio: https://example.com/a.mp3');
  run.name; // "speech_to_text" when returned by run-task payload

  TASK_TO_PRECONTEXT_NAME.speech_to_text; // "stt" precontext mapping
  TASK_TO_RUN_OUTPUT_NAME.speech_to_text; // "speech_to_text" run-task mapping
}
```

### 3) Optional live API smoke tests

Set `INTERFAZE_API_KEY`, then run one request per major surface:
- OCR (`complete` + `getPrecontextByName(..., "ocr")`)
- STT (`runTask("speech_to_text", ...)`)
- Web (`runTask("web_search", ...)`)
- Translation (`runTask("translate", ...)`)

This verifies that docs-aligned response aliases and precontext unions match real payloads.

## License

MIT
