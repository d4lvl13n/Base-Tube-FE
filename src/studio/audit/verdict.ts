import { audit } from '../copy/audit';

export type ScoreTone = 'success' | 'warning' | 'danger';

export interface ReadScore {
  /** One decimal: "6.8". */
  text: string;
  word: string;
  tone: ScoreTone;
}

const { words } = audit.result;

/** The score as people read it. Some servers send it as text. */
export function readScore(value: number | string): ReadScore {
  const score = Number(value) || 0;
  const text = score.toFixed(1);
  if (score >= 8) return { text, word: words.excellent, tone: 'success' };
  if (score >= 7) return { text, word: words.good, tone: 'success' };
  if (score >= 5) return { text, word: words.average, tone: 'warning' };
  return { text, word: words.weak, tone: 'danger' };
}

export interface Fix {
  text: string;
  /** The problem it answers, when one of the listed problems is about the same thing. */
  why?: string;
}

const COMMON = new Set(['about', 'also', 'from', 'have', 'image', 'into', 'just', 'like', 'look', 'make', 'more', 'most', 'much', 'only', 'other', 'over', 'some', 'than', 'that', 'their', 'them', 'then', 'there', 'they', 'this', 'thumbnail', 'very', 'video', 'viewer', 'viewers', 'what', 'when', 'which', 'with', 'would', 'your']);
/** The words that say what a sentence is about, cut short so "color" meets "colors". */
const WORD = new RegExp('\\p{L}{4,}', 'gu');
const topics = (text: string) =>
  Array.from(new Set((text.toLowerCase().match(WORD) ?? []).filter((word) => !COMMON.has(word)).map((word) => word.slice(0, 5))));

/**
 * The audit lists its problems and its fixes separately and does not say which goes with
 * which. A problem stands under a fix only when both speak of the same thing; the others
 * are returned apart, so no reason is invented.
 */
export function pairFixes(suggestions: string[], weaknesses: string[]): { fixes: Fix[]; problems: string[] } {
  const problems = weaknesses.map(topics);
  const pairs = suggestions.flatMap((suggestion, fix) => {
    const about = topics(suggestion);
    return problems.map((words, problem) => ({ fix, problem, shared: about.filter((word) => words.includes(word)).length }));
  }).filter((pair) => pair.shared > 0)
    .sort((a, b) => b.shared - a.shared || Math.abs(a.fix - a.problem) - Math.abs(b.fix - b.problem) || a.fix - b.fix);
  const why = new Map<number, number>();
  const used = new Set<number>();
  for (const { fix, problem } of pairs) if (!why.has(fix) && !used.has(problem)) { why.set(fix, problem); used.add(problem); }
  return {
    fixes: suggestions.map((text, index) => ({ text, why: why.has(index) ? weaknesses[why.get(index)!] : undefined })),
    problems: weaknesses.filter((_, index) => !used.has(index)),
  };
}

const UNKNOWN = new Set(['', 'auto', 'general', 'other']);
/** "real estate" and "Real Estate" are one category; an unknown one is empty. */
export function categoryName(value: string | null | undefined): string {
  const name = (value ?? '').trim();
  return UNKNOWN.has(name.toLowerCase()) ? '' : name.charAt(0).toUpperCase() + name.slice(1);
}
