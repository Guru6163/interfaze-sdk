import OpenAI from 'openai';
import type { ClientOptions } from 'openai';
import type {
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionContentPart
} from 'openai/resources/chat/completions';
import type { InterfazeCompletion } from '../types/response';
import type { TaskName, TaskResultName } from '../types/tasks';
import { TASK_TO_RUN_OUTPUT_NAME } from '../types/tasks';

export class InterfazeClient {
  private client: OpenAI;

  constructor(options?: Partial<ClientOptions> & { apiKey: string }) {
    this.client = new OpenAI({
      ...options,
      baseURL: 'https://api.interfaze.ai/v1'
    });
  }

  async complete(
    params: ChatCompletionCreateParamsNonStreaming
  ): Promise<InterfazeCompletion> {
    const response = await this.client.chat.completions.create(params);
    return response as unknown as InterfazeCompletion;
  }

  async runTask<T = unknown>(
    task: TaskName,
    prompt: string,
    imageUrl?: string
  ): Promise<{ name: TaskResultName; result: T }> {
    const content: ChatCompletionContentPart[] = [{ type: 'text', text: prompt }];
    if (imageUrl) {
      content.push({ type: 'image_url', image_url: { url: imageUrl } });
    }

    const response = await this.client.chat.completions.create({
      model: 'interfaze-beta',
      messages: [
        { role: 'system', content: `<task>${task}</task>` },
        { role: 'user', content }
      ],
      response_format: { type: 'json_object' }
    });

    const raw = JSON.parse(response.choices[0]?.message?.content ?? '{}') as {
      name?: TaskResultName;
      result?: T;
    };
    return {
      name: raw.name ?? TASK_TO_RUN_OUTPUT_NAME[task],
      result: raw.result as T
    };
  }
}
