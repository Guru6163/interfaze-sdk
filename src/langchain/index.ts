import type { PrecontextItem } from '../types/precontext';

export class InterfazePrecontextStore {
  private results: Map<string, PrecontextItem[]> = new Map();

  set(runId: string, precontext: PrecontextItem[]): void {
    this.results.set(runId, precontext);
  }

  get(runId: string): PrecontextItem[] | undefined {
    return this.results.get(runId);
  }

  getLatest(): PrecontextItem[] | undefined {
    const keys = Array.from(this.results.keys());
    if (keys.length === 0) return undefined;
    return this.results.get(keys[keys.length - 1]);
  }

  clear(): void {
    this.results.clear();
  }
}

// Usage instructions:
//
// import { BaseCallbackHandler } from "langchain/callbacks";
// import { InterfazePrecontextStore } from "interfaze-types/langchain";
//
// class InterfazePrecontextHandler extends BaseCallbackHandler {
//   name = "interfaze_precontext";
//   constructor(private store: InterfazePrecontextStore) { super(); }
//
//   async handleLLMEnd(output: LLMResult, runId: string) {
//     const raw = output.generations[0]?.[0]?.generationInfo;
//     if (raw?.precontext) {
//       this.store.set(runId, raw.precontext);
//     }
//   }
// }
