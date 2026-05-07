import { describe, it, expect } from 'vitest';
import {
  parsePrecontextFromRawStream,
  getStreamPrecontextByName
} from './stream';

function makeStream(text: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(text));
      controller.close();
    }
  });
}

function makeChunkedStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let i = 0;
  return new ReadableStream({
    pull(controller) {
      if (i < chunks.length) {
        controller.enqueue(encoder.encode(chunks[i++]));
      } else {
        controller.close();
      }
    }
  });
}

const REAL_OCR_PRECONTEXT = JSON.stringify([
  {
    name: 'ocr',
    result: {
      extracted_text: 'California\nDRIVER LICENSE\nDL Y4067081',
      sections: [
        {
          text: 'California\nDRIVER LICENSE\nDL Y4067081',
          lines: [
            {
              text: 'California',
              bounds: {
                top_left: { x: 63, y: 89 },
                top_right: { x: 268, y: 89 },
                bottom_right: { x: 268, y: 129 },
                bottom_left: { x: 63, y: 129 },
                width: 205,
                height: 40
              },
              average_confidence: 0.99,
              words: [
                {
                  text: 'California',
                  bounds: {
                    top_left: { x: 64, y: 90 },
                    top_right: { x: 267, y: 89 },
                    bottom_right: { x: 267, y: 130 },
                    bottom_left: { x: 63, y: 130 },
                    width: 203.5,
                    height: 40.5
                  },
                  confidence: 0.99
                }
              ]
            }
          ]
        }
      ],
      width: 698,
      height: 525
    }
  }
]);

const REAL_STT_PRECONTEXT = JSON.stringify([
  {
    name: 'stt',
    result: {
      text: 'I just started a round of amoxicillin.',
      chunks: [
        { timestamp: [0.28, 4.0], text: 'I just started a round of amoxicillin.' }
      ]
    }
  }
]);

function makeSSELines(contents: string[]): string {
  return (
    contents
      .map(
        (c) =>
          `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}`
      )
      .join('\n') + '\ndata: [DONE]\n'
  );
}

describe('parsePrecontextFromRawStream', () => {
  it('parses OCR precontext and streams text correctly', async () => {
    const rawInput =
      `<precontext>${REAL_OCR_PRECONTEXT}</precontext>\n` +
      makeSSELines(['Hello', ' world']);

    const { precontext, stream } = await parsePrecontextFromRawStream(
      makeStream(rawInput)
    );

    expect(precontext).toHaveLength(1);
    expect(precontext[0].name).toBe('ocr');

    const ocr = getStreamPrecontextByName(precontext, 'ocr');
    expect(ocr).toBeDefined();
    expect(ocr?.result.extracted_text).toBe(
      'California\nDRIVER LICENSE\nDL Y4067081'
    );
    expect(ocr?.result.sections[0].lines[0].average_confidence).toBe(0.99);
    expect(ocr?.result.sections[0].lines[0].words[0].confidence).toBe(0.99);
    expect(ocr?.result.width).toBe(698);
    expect(ocr?.result.height).toBe(525);

    const chunks: Array<{ content: string; isDone: boolean }> = [];
    for await (const chunk of stream) {
      chunks.push(chunk);
    }

    const textChunks = chunks.filter((c) => !c.isDone);
    expect(textChunks.map((c) => c.content).join('')).toBe('Hello world');
    expect(chunks.find((c) => c.isDone)).toBeDefined();
  });

  it('parses STT precontext correctly', async () => {
    const rawInput =
      `<precontext>${REAL_STT_PRECONTEXT}</precontext>\n` +
      makeSSELines(['Transcribed.']);

    const { precontext } = await parsePrecontextFromRawStream(makeStream(rawInput));

    const stt = getStreamPrecontextByName(precontext, 'stt');
    expect(stt).toBeDefined();
    expect(stt?.result.text).toBe('I just started a round of amoxicillin.');
    expect(stt?.result.chunks[0].timestamp).toEqual([0.28, 4.0]);
  });

  it('handles multi-task precontext (OCR + translate)', async () => {
    const multiPrecontext = JSON.stringify([
      {
        name: 'ocr',
        result: { extracted_text: 'Hello', sections: [], width: 100, height: 100 }
      },
      {
        name: 'translate',
        result: {
          translated_text: '你好',
          source_language: 'en',
          target_language: 'zh',
          batch_size: 1
        }
      }
    ]);

    const rawInput = `<precontext>${multiPrecontext}</precontext>\n` + makeSSELines(['Done']);
    const { precontext } = await parsePrecontextFromRawStream(makeStream(rawInput));

    expect(precontext).toHaveLength(2);
    expect(precontext[0].name).toBe('ocr');
    expect(precontext[1].name).toBe('translate');

    const translate = getStreamPrecontextByName(precontext, 'translate');
    expect(translate?.result.translated_text).toBe('你好');
  });

  it('handles stream with NO precontext prefix (header not set)', async () => {
    const rawInput = makeSSELines(['Hello', ' there']);
    const { precontext, stream } = await parsePrecontextFromRawStream(makeStream(rawInput));

    expect(precontext).toEqual([]);

    const chunks: Array<{ content: string; isDone: boolean }> = [];
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    const text = chunks
      .filter((c) => !c.isDone)
      .map((c) => c.content)
      .join('');
    expect(text).toBe('Hello there');
  });

  it('handles precontext split across multiple network chunks', async () => {
    const fullPrecontext = `<precontext>${REAL_OCR_PRECONTEXT}</precontext>`;
    const sse = makeSSELines(['streaming', ' works']);
    const splitAt = Math.floor(fullPrecontext.length / 2);
    const chunks = [
      fullPrecontext.slice(0, splitAt),
      fullPrecontext.slice(splitAt) + '\n' + sse
    ];

    const { precontext, stream } = await parsePrecontextFromRawStream(
      makeChunkedStream(chunks)
    );

    expect(precontext).toHaveLength(1);
    expect(precontext[0].name).toBe('ocr');

    const texts: string[] = [];
    for await (const chunk of stream) {
      if (!chunk.isDone) texts.push(chunk.content);
    }
    expect(texts.join('')).toBe('streaming works');
  });

  it('parses precontext embedded inside SSE delta content', async () => {
    const embedded = `<precontext>${REAL_OCR_PRECONTEXT}</precontext>`;
    const rawInput = makeSSELines([`${embedded}Hello`, ' world']);

    const { precontext, stream } = await parsePrecontextFromRawStream(
      makeStream(rawInput)
    );

    expect(precontext).toHaveLength(1);
    expect(precontext[0].name).toBe('ocr');

    const out: string[] = [];
    for await (const chunk of stream) {
      if (!chunk.isDone) out.push(chunk.content);
    }

    expect(out.join('')).toBe('Hello world');
  });

  it('handles malformed/empty precontext JSON gracefully', async () => {
    const rawInput =
      '<precontext>NOT VALID JSON AT ALL</precontext>\n' +
      makeSSELines(['Still works']);

    const { precontext, stream } = await parsePrecontextFromRawStream(
      makeStream(rawInput)
    );

    expect(precontext).toEqual([]);

    const chunks: Array<{ content: string; isDone: boolean }> = [];
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    expect(
      chunks
        .filter((c) => !c.isDone)
        .map((c) => c.content)
        .join('')
    ).toBe('Still works');
  });

  it('marks first content chunk with isFirst: true', async () => {
    const rawInput =
      `<precontext>${REAL_OCR_PRECONTEXT}</precontext>\n` + makeSSELines(['A', 'B', 'C']);

    const { stream } = await parsePrecontextFromRawStream(makeStream(rawInput));

    const chunks: Array<{ isFirst: boolean; isDone: boolean }> = [];
    for await (const chunk of stream) {
      if (!chunk.isDone) chunks.push(chunk);
    }

    expect(chunks[0].isFirst).toBe(true);
    expect(chunks[1].isFirst).toBe(false);
    expect(chunks[2].isFirst).toBe(false);
  });

  it('getStreamPrecontextByName returns undefined for missing task', async () => {
    const rawInput =
      `<precontext>${REAL_OCR_PRECONTEXT}</precontext>\n` + makeSSELines(['x']);

    const { precontext } = await parsePrecontextFromRawStream(makeStream(rawInput));

    expect(getStreamPrecontextByName(precontext, 'stt')).toBeUndefined();
    expect(getStreamPrecontextByName(precontext, 'ocr')).toBeDefined();
  });

  it('handles empty stream gracefully', async () => {
    const { precontext, stream } = await parsePrecontextFromRawStream(makeStream(''));

    expect(precontext).toEqual([]);

    const chunks: unknown[] = [];
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    expect(chunks).toHaveLength(0);
  });
});
