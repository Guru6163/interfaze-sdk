import { InterfazeClient, getPrecontextByName, isAutoApprovable } from '../src';
import { zodResponseFormat } from 'openai/helpers/zod';
import { z } from 'zod';

const DocumentSchema = z.object({
  document_number: z.string(),
  full_name: z.string(),
  date_of_birth: z.string(),
  expiry_date: z.string()
});

interface BatchResult {
  url: string;
  status: 'approved' | 'needs_review' | 'failed';
  data?: z.infer<typeof DocumentSchema>;
  confidence?: number;
  lowConfidenceFields?: string[];
  error?: string;
}

async function processDocumentBatch(
  imageUrls: string[],
  options = { concurrency: 3, retries: 2 }
): Promise<BatchResult[]> {
  const client = new InterfazeClient({ apiKey: process.env.INTERFAZE_API_KEY! });
  const results: BatchResult[] = [];

  for (let i = 0; i < imageUrls.length; i += options.concurrency) {
    const chunk = imageUrls.slice(i, i + options.concurrency);

    const chunkResults = await Promise.allSettled(
      chunk.map(async (url): Promise<BatchResult> => {
        let lastError: Error | null = null;

        for (let attempt = 0; attempt <= options.retries; attempt++) {
          try {
            const response = await client.complete({
              model: 'interfaze-beta',
              messages: [
                {
                  role: 'user',
                  content: [
                    { type: 'text', text: 'Extract document details from this ID' },
                    { type: 'image_url', image_url: { url } }
                  ]
                }
              ],
              response_format: zodResponseFormat(DocumentSchema, 'doc_schema')
            });

            const ocr = getPrecontextByName(response, 'ocr');
            const data = JSON.parse(
              response.choices[0]?.message?.content ?? '{}'
            ) as z.infer<typeof DocumentSchema>;

            if (!ocr) {
              return { url, status: 'needs_review', data };
            }

            const canAutoApprove = isAutoApprovable(ocr.result, 0.95, 0);
            const summary = {
              overall: ocr.result.sections[0]?.lines[0]?.average_confidence ?? 0
            };

            return {
              url,
              status: canAutoApprove ? 'approved' : 'needs_review',
              data,
              confidence: summary.overall
            };
          } catch (err) {
            lastError = err as Error;
            if (attempt < options.retries) {
              await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
            }
          }
        }

        return { url, status: 'failed', error: lastError?.message };
      })
    );

    for (const result of chunkResults) {
      if (result.status === 'fulfilled') {
        results.push(result.value);
      } else {
        results.push({
          url: 'unknown',
          status: 'failed',
          error: (result.reason as Error | undefined)?.message
        });
      }
    }

    if (i + options.concurrency < imageUrls.length) {
      await new Promise((r) => setTimeout(r, 100));
    }
  }

  return results;
}

async function main() {
  const urls = [
    'https://r2public.jigsawstack.com/interfaze/examples/id.jpg',
    'https://r2public.jigsawstack.com/interfaze/examples/id.jpg'
  ];

  console.log(`Processing ${urls.length} documents...`);
  const results = await processDocumentBatch(urls);

  const approved = results.filter((r) => r.status === 'approved');
  const needsReview = results.filter((r) => r.status === 'needs_review');
  const failed = results.filter((r) => r.status === 'failed');

  console.log(`Approved: ${approved.length}`);
  console.log(`Needs review: ${needsReview.length}`);
  console.log(`Failed: ${failed.length}`);
}

main().catch(console.error);
