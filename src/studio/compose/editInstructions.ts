import type { StudioEditPreserve } from '../../types/thumbnailStudio';

/** What the image model is told. These sentences are never shown to a person. */
export type ThumbnailEditTarget = 'custom' | 'background' | 'framing' | 'expression' | 'headline';
export function preciseEditInstruction(target: ThumbnailEditTarget, instruction: string): string {
  if (target === 'headline') return `Replace the headline with exactly ${JSON.stringify(instruction.trim())}. Render the replacement exactly once, with legible typography that fits the existing design. Preserve the subject identity, expression, background, composition, lighting, colors, and all other text. Change only the headline and do not add additional words.`;
  const keep = { background: 'subject identity, expression, subject position, and existing text', framing: 'subject identity, expression, background style, and existing text', expression: 'person identity, clothing, background, composition, and existing text', custom: 'everything the request does not explicitly ask to change' }[target];
  return `Requested change${target === 'custom' ? '' : ` (${target})`}: ${instruction.trim()}\nPreserve ${keep}. Make only the requested change.`;
}
/** The longest change a person writes: the server takes 3,000 characters with the sentences added here. */
export const LONGEST_CHANGE = 2800;
export const REMOVE_TEXT_INSTRUCTION = 'Remove the added headline, captions and text graphics. Reconstruct only the areas they covered to match the surrounding image. Preserve the subject identity, expression, framing, background, lighting, colors and authentic product markings. Do not add any replacement text.';

/** The creator's own words inside an instruction written above. Null when it was not written here. */
export function readEditInstruction(instruction: string): { target: ThumbnailEditTarget; words: string } | null {
  if (instruction === REMOVE_TEXT_INSTRUCTION) return { target: 'headline', words: '' };
  const change = /^Requested change(?: \((background|framing|expression)\))?: ([\s\S]*)\nPreserve [^\n]*$/.exec(instruction);
  if (change) return { target: (change[1] as ThumbnailEditTarget) || 'custom', words: change[2] };
  const headline = /^Replace the headline with exactly ("(?:[^"\\]|\\.)*")\./.exec(instruction);
  return headline ? { target: 'headline', words: JSON.parse(headline[1]) } : null;
}

export const EDIT_PARTS = ['custom', 'background', 'framing', 'expression'] as const;
export type EditPart = (typeof EDIT_PARTS)[number];
/** What cannot be kept while this part changes. */
export const changedBy = (part: EditPart): StudioEditPreserve | null => (part === 'framing' ? 'composition' : part === 'background' ? 'background' : null);
