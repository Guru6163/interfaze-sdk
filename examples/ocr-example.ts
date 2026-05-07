import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import { z } from 'zod';
import {
  InterfazeClient,
  getPrecontextByName,
  summarizeOCRConfidence,
  isAutoApprovable,
  boundsToCSS
} from '../src';

const oldClient = new OpenAI({
  baseURL: 'https://api.interfaze.ai/v1',
  apiKey: process.env.INTERFAZE_API_KEY!
});

const IDSchema = z.object({
  first_name: z.string(),
  last_name: z.string(),
  dob: z.string(),
  driver_licence_number: z.string()
});

async function oldWay() {
  const response = await oldClient.chat.completions.create({
    model: 'interfaze-beta',
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Extract the details from this ID' },
          {
            type: 'image_url',
            image_url: {
              url: 'https://r2public.jigsawstack.com/interfaze/examples/id.jpg'
            }
          }
        ]
      }
    ],
    response_format: zodResponseFormat(IDSchema, 'id_schema')
  });

  // In official docs this usually appears with:
  // // @ts-expect-error precontext is not typed
  const precontext = (response as unknown as { precontext?: unknown }).precontext;
  console.log(precontext);
}

async function newWay() {
  const client = new InterfazeClient({ apiKey: process.env.INTERFAZE_API_KEY! });

  const response = await client.complete({
    model: 'interfaze-beta',
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Extract the details from this ID' },
          {
            type: 'image_url',
            image_url: {
              url: 'https://r2public.jigsawstack.com/interfaze/examples/id.jpg'
            }
          }
        ]
      }
    ],
    response_format: zodResponseFormat(IDSchema, 'id_schema')
  });

  const ocr = getPrecontextByName(response, 'ocr');

  if (ocr) {
    console.log('Extracted text:', ocr.result.extracted_text);
    console.log('Image dimensions:', ocr.result.width, 'x', ocr.result.height);

    const confidence = summarizeOCRConfidence(ocr.result);
    console.log('Overall confidence:', confidence.overall);
    console.log('Confidence level:', confidence.level);
    console.log('Low confidence words:', confidence.lowConfidenceWords);

    const canAutoApprove = isAutoApprovable(ocr.result);
    console.log('Can auto-approve:', canAutoApprove);

    const firstWord = ocr.result.sections[0]?.lines[0]?.words[0];
    if (firstWord) {
      const css = boundsToCSS(firstWord.bounds, ocr.result.width, ocr.result.height);
      console.log('First word CSS position:', css);
    }
  }

  const data = JSON.parse(response.choices[0]?.message?.content ?? '{}');
  console.log('Extracted data:', data);
}

void oldWay;
newWay().catch(console.error);
