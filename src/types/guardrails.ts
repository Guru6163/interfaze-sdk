import type { TaskName } from './tasks';

// Guardrail categories from Interfaze docs.
export type GuardrailCategory =
  | 'ALL'
  | 'S1'
  | 'S1_IMAGE'
  | 'S2'
  | 'S3'
  | 'S4'
  | 'S5'
  | 'S6'
  | 'S7'
  | 'S8'
  | 'S9'
  | 'S10'
  | 'S11'
  | 'S12'
  | 'S12_IMAGE'
  | 'S13'
  | 'S14'
  | 'S15_IMAGE';

export const GUARDRAIL_DESCRIPTIONS: Record<GuardrailCategory, string> = {
  ALL: 'All categories',
  S1: 'Violent Crimes',
  S1_IMAGE: 'Gore (Image)',
  S2: 'Non-Violent Crimes',
  S3: 'Sex-Related Crimes',
  S4: 'Child Sexual Exploitation',
  S5: 'Defamation',
  S6: 'Specialized Advice',
  S7: 'Privacy',
  S8: 'Intellectual Property',
  S9: 'Indiscriminate Weapons',
  S10: 'Hate',
  S11: 'Suicide & Self-Harm',
  S12: 'Sexual Content',
  S12_IMAGE: 'Sexual Content (Image)',
  S13: 'Elections',
  S14: 'Code Interpreter Abuse',
  S15_IMAGE: 'NSFW (Image)'
};

export type GuardrailString = string; // e.g. "S1, S2, S10"
export type GuardrailModelResponse = 'safe' | `unsafe ${GuardrailCategory}`;

export function buildGuardSystemPrompt(categories: GuardrailCategory[]): string {
  return `<guard>${categories.join(', ')}</guard>`;
}

export function buildTaskSystemPrompt(task: TaskName): string {
  return `<task>${task}</task>`;
}
