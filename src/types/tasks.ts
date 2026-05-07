export type TaskName =
  | 'ocr'
  | 'object_detection'
  | 'gui_detection'
  | 'web_search'
  | 'scraper'
  | 'speech_to_text'
  | 'translate';

export type TaskResultName = TaskName | 'stt';

export type TaskToPrecontextName<T extends TaskName> = T extends 'speech_to_text'
  ? 'stt'
  : T;

export interface RunTaskResponse<T, TName extends TaskResultName = TaskResultName> {
  name: TName;
  result: T;
}

export type TaskSystemPrompt = `<task>${TaskName}</task>`;

export const TASK_TO_PRECONTEXT_NAME: Record<TaskName, TaskResultName> = {
  ocr: 'ocr',
  object_detection: 'object_detection',
  gui_detection: 'gui_detection',
  web_search: 'web_search',
  scraper: 'scraper',
  speech_to_text: 'stt',
  translate: 'translate'
};

// Run-task responses usually echo the task name directly.
export const TASK_TO_RUN_OUTPUT_NAME: Record<TaskName, TaskResultName> = {
  ocr: 'ocr',
  object_detection: 'object_detection',
  gui_detection: 'gui_detection',
  web_search: 'web_search',
  scraper: 'scraper',
  speech_to_text: 'speech_to_text',
  translate: 'translate'
};
