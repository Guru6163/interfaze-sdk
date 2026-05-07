/**
 * BEFORE (broken — what every developer hits today):
 *
 * const stream = await openai.chat.completions.create({ stream: true, ... });
 * // precontext is undefined — completely lost
 * // @ts-expect-error precontext is not typed
 * const precontext = (await stream.finalMessage()).precontext; // undefined!
 *
 *
 * AFTER (with interfaze-types):
 *
 * const { precontext, stream } = await createInterfazeStream({ ... });
 * // precontext is fully typed, available before first token
 * const ocr = getStreamPrecontextByName(precontext, 'ocr');
 * console.log(ocr?.result.sections[0].lines[0].average_confidence); // 0.99
 */

import {
  createInterfazeStream,
  getStreamPrecontextByName
} from '../src/utils/stream';
import {
  summarizeOCRConfidence,
  isAutoApprovable
} from '../src/utils/confidence';

async function main() {
  if (!process.env.INTERFAZE_API_KEY) {
    throw new Error('Set INTERFAZE_API_KEY env var');
  }

  console.log('Starting stream with precontext...\n');

  const { precontext, stream } = await createInterfazeStream({
    apiKey: process.env.INTERFAZE_API_KEY,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Describe what you see in this ID document in detail.' },
          {
            type: 'image_url',
            image_url: { url: 'https://r2public.jigsawstack.com/interfaze/examples/id.jpg' }
          }
        ]
      }
    ]
  });

  console.log('=== PRECONTEXT (available before first token) ===');
  console.log(`Tasks detected: ${precontext.map((p) => p.name).join(', ')}`);

  const ocr = getStreamPrecontextByName(precontext, 'ocr');
  if (ocr) {
    console.log(`\nOCR extracted text:\n${ocr.result.extracted_text}`);
    console.log(`\nImage dimensions: ${ocr.result.width}x${ocr.result.height}px`);

    const confidence = summarizeOCRConfidence(ocr.result);
    console.log('\nConfidence summary:');
    console.log(`  Overall: ${(confidence.overall * 100).toFixed(1)}%`);
    console.log(`  Level: ${confidence.level}`);
    console.log(`  Word count: ${confidence.wordCount}`);
    console.log(`  Low confidence words: ${confidence.lowConfidenceWords.length}`);
    console.log(`  Auto-approvable: ${isAutoApprovable(ocr.result)}`);
  }

  console.log('\n=== STREAMING TEXT ===');
  process.stdout.write('Response: ');

  let totalChunks = 0;
  for await (const chunk of stream) {
    if (chunk.isDone) break;
    process.stdout.write(chunk.content);
    totalChunks++;
  }

  console.log(`\n\nTotal chunks received: ${totalChunks}`);
}

main().catch(console.error);
