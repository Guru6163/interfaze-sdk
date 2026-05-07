import type { OCRLine, OCRResult, OCRSection, OCRWord } from '../types/precontext';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export const CONFIDENCE_THRESHOLDS = {
  high: 0.95,
  medium: 0.8
} as const;

export function getConfidenceLevel(score: number): ConfidenceLevel {
  if (score >= CONFIDENCE_THRESHOLDS.high) return 'high';
  if (score >= CONFIDENCE_THRESHOLDS.medium) return 'medium';
  return 'low';
}

export interface DocumentConfidenceSummary {
  overall: number;
  level: ConfidenceLevel;
  wordCount: number;
  lowConfidenceWords: Array<{ text: string; confidence: number }>;
  highConfidenceRate: number;
}

export function summarizeOCRConfidence(result: OCRResult): DocumentConfidenceSummary {
  const allWords: OCRWord[] = result.sections.flatMap((s: OCRSection) =>
    s.lines.flatMap((l: OCRLine) => l.words)
  );

  if (allWords.length === 0) {
    return {
      overall: 0,
      level: 'low',
      wordCount: 0,
      lowConfidenceWords: [],
      highConfidenceRate: 0
    };
  }

  const total = allWords.reduce((sum, w) => sum + w.confidence, 0);
  const overall = total / allWords.length;
  const lowConfidenceWords = allWords
    .filter((w) => w.confidence < CONFIDENCE_THRESHOLDS.medium)
    .map((w) => ({ text: w.text, confidence: w.confidence }));
  const highCount = allWords.filter(
    (w) => w.confidence >= CONFIDENCE_THRESHOLDS.high
  ).length;

  return {
    overall,
    level: getConfidenceLevel(overall),
    wordCount: allWords.length,
    lowConfidenceWords,
    highConfidenceRate: highCount / allWords.length
  };
}

export function isAutoApprovable(
  result: OCRResult,
  minOverall = CONFIDENCE_THRESHOLDS.high,
  maxLowConfidenceWords = 0
): boolean {
  const summary = summarizeOCRConfidence(result);
  return (
    summary.overall >= minOverall &&
    summary.lowConfidenceWords.length <= maxLowConfidenceWords
  );
}
