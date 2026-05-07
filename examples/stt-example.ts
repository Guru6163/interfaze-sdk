import { InterfazeClient } from '../src';

async function main() {
  const client = new InterfazeClient({ apiKey: process.env.INTERFAZE_API_KEY! });

  const stt = await client.runTask<{
    text: string;
    chunks: Array<{ timestamp: [number, number]; text: string }>;
  }>(
    'speech_to_text',
    'Transcribe this audio and include chunk timestamps.'
  );

  console.log('Transcript:', stt.text);
  for (const chunk of stt.chunks) {
    console.log(`[${chunk.timestamp[0]} - ${chunk.timestamp[1]}] ${chunk.text}`);
  }
}

main().catch(console.error);
