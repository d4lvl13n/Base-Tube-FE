import type { Ink } from './geometry';

/** The faces the server draws with, then the closest ones a computer has. */
export const FACES: Record<string, string> = {
  condensed: "'DejaVu Sans', Verdana, 'Geneva', sans-serif",
  sans: "'DejaVu Sans', Verdana, 'Geneva', sans-serif",
  serif: "'DejaVu Serif', Georgia, serif",
  mono: "'DejaVu Sans Mono', Menlo, Consolas, monospace",
  impact: "Impact, 'Arial Narrow Bold', sans-serif",
};
/** Impact is bold as it is; the others are used in bold. */
export const weightOf = (font: string) => (font === 'impact' ? 400 : 700);

let context: CanvasRenderingContext2D | null | undefined;
const seen = new Map<string, Ink>();

/** The size of a word's ink at 128 px. Without a canvas (tests), an estimate. */
export function measureInk(text: string, font: string): Ink {
  const key = `${font}:${text}`;
  const known = seen.get(key);
  if (known) return known;
  if (context === undefined) context = typeof CanvasRenderingContext2D === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  let ink: Ink = { width: Math.max(1, text.length * 86), height: 97, left: 0, ascent: 95 };
  if (context) {
    context.font = `${weightOf(font)} 128px ${FACES[font] ?? FACES.sans}`;
    const measured = context.measureText(text);
    ink = {
      width: Math.max(1, measured.actualBoundingBoxLeft + measured.actualBoundingBoxRight),
      height: Math.max(1, measured.actualBoundingBoxAscent + measured.actualBoundingBoxDescent),
      left: measured.actualBoundingBoxLeft,
      ascent: measured.actualBoundingBoxAscent,
    };
  }
  if (seen.size > 200) seen.clear();
  seen.set(key, ink);
  return ink;
}
