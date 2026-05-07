import type { PrecontextItem } from '../types/precontext';

export interface InterfazeStreamChunk {
  content: string;
  isFirst: boolean;
  isDone: boolean;
}

export interface StreamWithPrecontext {
  precontext: PrecontextItem[];
  stream: AsyncGenerator<InterfazeStreamChunk>;
  getText: () => Promise<string>;
}

export interface StreamParserOptions {
  precontextTimeout?: number;
}

const PRECONTEXT_OPEN = '<precontext>';
const PRECONTEXT_CLOSE = '</precontext>';
const SSE_DONE = '[DONE]';
const SSE_DATA_PREFIX = 'data: ';

export async function parsePrecontextFromRawStream(
  rawStream: ReadableStream<Uint8Array> | AsyncIterable<Uint8Array | string>,
  options: StreamParserOptions = {}
): Promise<StreamWithPrecontext> {
  const timeoutMs = options.precontextTimeout ?? 5000;
  const decoder = new TextDecoder();
  let buffer = '';
  let precontext: PrecontextItem[] = [];
  let precontextParsed = false;

  const iterable: AsyncIterable<Uint8Array | string> =
    rawStream instanceof ReadableStream
      ? readableStreamToAsyncIterable(rawStream)
      : rawStream;

  const iterator = iterable[Symbol.asyncIterator]();
  const startedAt = Date.now();
  let sawPrecontextOpen = false;

  while (!precontextParsed) {
    const next = await iterator.next();
    if (next.done) break;
    const text =
      typeof next.value === 'string'
        ? next.value
        : decoder.decode(next.value, { stream: true });
    buffer += text;

    if (!sawPrecontextOpen && buffer.includes(PRECONTEXT_OPEN)) {
      sawPrecontextOpen = true;
    }

    const firstDataIdx = buffer.indexOf(SSE_DATA_PREFIX);
    const firstOpenIdx = buffer.indexOf(PRECONTEXT_OPEN);
    if (firstDataIdx !== -1 && (firstOpenIdx === -1 || firstDataIdx < firstOpenIdx)) {
      const embedded = tryParseEmbeddedPrecontextFromSseBuffer(buffer);
      if (embedded.length > 0) {
        precontext = embedded;
      }
      precontextParsed = true;
      break;
    }

    const closeIdx = buffer.indexOf(PRECONTEXT_CLOSE);
    if (closeIdx !== -1) {
      const openIdx = buffer.indexOf(PRECONTEXT_OPEN);
      const prefix = openIdx === -1 ? '' : buffer.slice(0, openIdx).trimStart();
      const isRawPrecontextPrefix = openIdx !== -1 && !prefix.startsWith(SSE_DATA_PREFIX);

      if (isRawPrecontextPrefix) {
        const jsonStr = buffer
          .slice(openIdx + PRECONTEXT_OPEN.length, closeIdx)
          .trim();
        const parsed = parsePrecontextJson(jsonStr);
        if (parsed) {
          precontext = parsed;
        } else {
          precontext = [];
        }
      }

      if (isRawPrecontextPrefix) {
        buffer = buffer.slice(closeIdx + PRECONTEXT_CLOSE.length);
        precontextParsed = true;
        break;
      }
    }

    if (!sawPrecontextOpen && Date.now() - startedAt >= timeoutMs) {
      precontextParsed = true;
      break;
    }
  }

  if (!precontextParsed) {
    precontextParsed = true;
  }

  const collectedText: string[] = [];

  async function* generateChunks(): AsyncGenerator<InterfazeStreamChunk> {
    let isFirst = true;
    let lineBuffer = buffer;
    let embeddedCapture = false;
    let embeddedBuffer = '';
    const hasEmbeddedTagsInBuffer = buffer.includes(PRECONTEXT_OPEN);
    let embeddedResolved = precontext.length > 0 && !hasEmbeddedTagsInBuffer;

    const stripEmbeddedPrecontext = (content: string): string => {
      if (embeddedResolved) return content;

      let input = content;
      let output = '';

      while (input.length > 0) {
        if (!embeddedCapture) {
          const openIdx = input.indexOf(PRECONTEXT_OPEN);
          if (openIdx === -1) {
            output += input;
            input = '';
            break;
          }
          output += input.slice(0, openIdx);
          embeddedCapture = true;
          embeddedBuffer = '';
          input = input.slice(openIdx);
        }

        embeddedBuffer += input;
        input = '';

        const openIdx = embeddedBuffer.indexOf(PRECONTEXT_OPEN);
        const closeIdx = embeddedBuffer.indexOf(PRECONTEXT_CLOSE);
        if (openIdx === -1 || closeIdx === -1 || closeIdx < openIdx) {
          break;
        }

        const jsonStr = embeddedBuffer
          .slice(openIdx + PRECONTEXT_OPEN.length, closeIdx)
          .trim();

        const parsed = parsePrecontextJson(jsonStr);
        if (parsed) {
          precontext = parsed;
        } else {
          precontext = [];
        }

        const after = embeddedBuffer.slice(closeIdx + PRECONTEXT_CLOSE.length);
        embeddedBuffer = '';
        embeddedCapture = false;
        embeddedResolved = true;
        input = after;
      }

      return output + input;
    };

    const flushCompleteLines = function* (): Generator<InterfazeStreamChunk> {
      const lines = lineBuffer.split('\n');
      lineBuffer = lines.pop() ?? '';
      for (const line of lines) {
        const result = parseSseLine(line);
        if (result !== null) {
          const normalizedContent = result.isDone
            ? ''
            : stripEmbeddedPrecontext(result.content);

          if (!result.isDone) {
            collectedText.push(normalizedContent);
          }

          yield {
            ...result,
            content: normalizedContent,
            isFirst
          };
          if (!result.isDone) {
            isFirst = false;
          }
        }
      }
    };

    for (const parsed of flushCompleteLines()) {
      yield parsed;
    }

    const dec = new TextDecoder();
    while (true) {
      const next = await iterator.next();
      if (next.done) break;
      const text =
        typeof next.value === 'string'
          ? next.value
          : dec.decode(next.value, { stream: true });
      lineBuffer += text;

      for (const parsed of flushCompleteLines()) {
        yield parsed;
      }
    }

    if (lineBuffer.trim()) {
      const result = parseSseLine(lineBuffer);
      if (result !== null) {
        const normalizedContent = result.isDone
          ? ''
          : stripEmbeddedPrecontext(result.content);

        if (!result.isDone) {
          collectedText.push(normalizedContent);
        }
        yield {
          ...result,
          content: normalizedContent,
          isFirst
        };
      }
    }
  }

  let consumed = false;
  const stream = generateChunks();

  return {
    precontext,
    stream,
    getText: async () => {
      if (!consumed) {
        for await (const _chunk of stream) {
          // Drain stream to collect text.
        }
        consumed = true;
      }
      return collectedText.join('');
    }
  };
}

function tryParseEmbeddedPrecontextFromSseBuffer(buffer: string): PrecontextItem[] {
  let capture = false;
  let captured = '';

  const lines = buffer.split('\n');
  for (const line of lines) {
    const parsedLine = parseSseLine(line);
    if (!parsedLine || parsedLine.isDone) continue;
    const content = parsedLine.content;

    if (!capture) {
      const openIdx = content.indexOf(PRECONTEXT_OPEN);
      if (openIdx === -1) continue;
      capture = true;
      captured = content.slice(openIdx);
    } else {
      captured += content;
    }

    const closeIdx = captured.indexOf(PRECONTEXT_CLOSE);
    if (closeIdx !== -1) {
      const jsonStr = captured
        .slice(PRECONTEXT_OPEN.length, closeIdx)
        .trim();
      return parsePrecontextJson(jsonStr) ?? [];
    }
  }

  return [];
}

function parsePrecontextJson(jsonStr: string): PrecontextItem[] | null {
  const candidates = [
    jsonStr,
    jsonStr.replace(/\\"/g, '"'),
    jsonStr
      .replace(/\\"/g, '"')
      .replace(/\\\\n/g, '\\n')
      .replace(/\\\\r/g, '\\r')
      .replace(/\\\\t/g, '\\t')
  ];

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      return Array.isArray(parsed)
        ? (parsed as PrecontextItem[])
        : [parsed as PrecontextItem];
    } catch {
      // Try next decoding strategy.
    }
  }

  return null;
}

export interface InterfazeStreamOptions {
  apiKey: string;
  baseURL?: string;
  model?: string;
  messages: Array<{ role: string; content: string | Array<unknown> }>;
  responseFormat?: unknown;
  systemPrompt?: string;
}

export async function createInterfazeStream(
  options: InterfazeStreamOptions
): Promise<StreamWithPrecontext> {
  const {
    apiKey,
    baseURL = 'https://api.interfaze.ai/v1',
    model = 'interfaze-beta',
    messages,
    responseFormat,
    systemPrompt
  } = options;

  const allMessages = systemPrompt
    ? [{ role: 'system', content: systemPrompt }, ...messages]
    : messages;

  const body: Record<string, unknown> = {
    model,
    messages: allMessages,
    stream: true
  };

  if (responseFormat) {
    body.response_format = responseFormat;
  }

  const response = await fetch(`${baseURL}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'x-show-additional-info': 'true'
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new InterfazeStreamError(
      `Interfaze API error: ${response.status} ${response.statusText}`,
      response.status,
      errorText
    );
  }

  if (!response.body) {
    throw new InterfazeStreamError('Response body is null', 0, '');
  }

  return parsePrecontextFromRawStream(response.body);
}

function parseSseLine(line: string): InterfazeStreamChunk | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith(SSE_DATA_PREFIX)) return null;

  const data = trimmed.slice(SSE_DATA_PREFIX.length).trim();

  if (data === SSE_DONE) {
    return { content: '', isFirst: false, isDone: true };
  }

  try {
    const parsed = JSON.parse(data) as {
      choices?: Array<{ delta?: { content?: string } }>;
    };
    const content = parsed?.choices?.[0]?.delta?.content ?? '';
    return { content, isFirst: false, isDone: false };
  } catch {
    return null;
  }
}

async function* readableStreamToAsyncIterable(
  stream: ReadableStream<Uint8Array>
): AsyncIterable<Uint8Array> {
  const reader = stream.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) yield value;
    }
  } finally {
    reader.releaseLock();
  }
}

export class InterfazeStreamError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly body: string
  ) {
    super(message);
    this.name = 'InterfazeStreamError';
  }
}

export function getStreamPrecontextByName<T extends PrecontextItem['name']>(
  precontext: PrecontextItem[],
  name: T
): Extract<PrecontextItem, { name: T }> | undefined {
  return precontext.find(
    (p): p is Extract<PrecontextItem, { name: T }> => p.name === name
  );
}

export async function parseStreamWithPrecontext(
  stream: AsyncIterable<string>
): Promise<{ precontext: PrecontextItem[]; textStream: AsyncIterable<string> }> {
  const parsed = await parsePrecontextFromRawStream(stream);

  async function* textStreamGenerator(): AsyncIterable<string> {
    for await (const chunk of parsed.stream) {
      if (!chunk.isDone && chunk.content) {
        yield chunk.content;
      }
    }
  }

  return {
    precontext: parsed.precontext,
    textStream: textStreamGenerator()
  };
}
