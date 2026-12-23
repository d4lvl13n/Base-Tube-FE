#!/usr/bin/env node
/**
 * Keeps the Studio on its design system. Fails on:
 *   - a colour typed by hand (hex, rgb, hsl) or a Tailwind palette colour (text-zinc-400):
 *     colours are written once, in src/studio/tokens.css, and used as st-* classes;
 *   - a sentence typed in a screen: words live in src/studio/copy;
 *   - decoration DESIGN.md rules out: gradients, pulsing marks, capitals, one-sided
 *     accent borders, sparkle icons, words joined by "·" or "|".
 *
 * A line that holds colour or words as data (the colours of a creator's own thumbnail)
 * says so: `// design-check: allow <reason>` on the line or the one above.
 *
 *   npm run lint:studio            every Studio file
 *   npm run lint:studio -- <path>  only files whose path contains <path>
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ts = createRequire(import.meta.url)('typescript');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const SCOPE = [
  'src/studio',
  'src/components/pages/CTREngine',
  'src/components/common/PreciseThumbnailEditor.tsx',
  'src/components/common/ThumbnailConceptComparison.tsx',
  'src/components/common/ThumbnailSubjectPicker.tsx',
];
const SKIP = /(__tests__|__mocks__|\.test\.|\.d\.ts$)/;
const COPY = /src\/studio\/copy\//;

const HAND_COLOUR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-z_-])|\b(?:rgba?|hsla?)\(\s*\d/i;
const PALETTE = /(?:^|[\s:"'`!])(?:-?)(?:bg|text|border(?:-[trblxy])?|ring(?:-offset)?|from|via|to|fill|stroke|shadow|outline|divide|decoration|placeholder|caret|accent)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|base-orange)(?:-\d{2,3})?\b/;
/** White and black overlays with a written shadow recipe are part of a component, not a colour choice. */
const NEUTRAL_RECIPE = /\b(?:rgb|rgba)\(\s*(?:255[_ ,]+255[_ ,]+255|0[_ ,]+0[_ ,]+0)\b[^)]*\)/gi;
const DECORATION = [
  [/\bbg-gradient-to-|\b(?:linear|radial|conic)-gradient\(/, 'gradient'],
  [/\banimate-(?:pulse|ping|bounce)\b/, 'pulsing mark'],
  [/(?:^|\s)(?:[a-z-]+:)*uppercase(?=\s|$)/, 'capitals'],
  [/\bborder-[lr]-(?:[2-9]|\[)/, 'accent border on one side'],
  [/\bbackdrop-blur/, 'glass'],
  [/\bmax-w-prose\b/, 'extra text width'],
];
const SEPARATOR = /\s[·|•]\s|^\s*[·|•]\s|\s[·|•]\s*$/;
const WORDS = /\p{L}{2,}/u;
const TEXT_PROPS = new Set(['aria-label', 'aria-description', 'aria-roledescription', 'aria-valuetext', 'title', 'placeholder', 'alt', 'label', 'description', 'hint', 'summary', 'emptyLabel', 'clearLabel']);

function files(target) {
  const full = path.join(root, target);
  if (statSync(full).isFile()) return [target];
  return readdirSync(full, { recursive: true })
    .map((name) => path.join(target, String(name)))
    .filter((name) => /\.(tsx?|css)$/.test(name) && statSync(path.join(root, name)).isFile());
}

function check(file) {
  const source = readFileSync(path.join(root, file), 'utf8');
  const lines = source.split('\n');
  const allowed = (line) => /design-check: allow \S/.test(lines[line] || '') || /design-check: allow \S/.test(lines[line - 1] || '');
  const found = [];
  const add = (line, rule, text) => { if (!allowed(line)) found.push({ file, line: line + 1, rule, text: text.trim().replace(/\s+/g, ' ').slice(0, 90) }); };

  if (file.endsWith('.css')) {
    if (file !== 'src/studio/tokens.css') lines.forEach((text, line) => {
      if (HAND_COLOUR.test(text.replace(NEUTRAL_RECIPE, ''))) add(line, 'colour', text);
      if (DECORATION[0][0].test(text)) add(line, 'gradient', text);
    });
    return found;
  }

  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const lineOf = (node) => tree.getLineAndCharacterOfPosition(node.getStart(tree)).line;
  const words = COPY.test(file);
  const visit = (node) => {
    if ((ts.isStringLiteralLike(node) || ts.isJsxText(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) && SEPARATOR.test(node.text)) add(lineOf(node), 'separator', node.text);
    if (ts.isImportSpecifier(node) && /^(?:Sparkles?|WandSparkles|Wand2?|Stars?)$/.test((node.propertyName || node.name).text) && !words) add(lineOf(node), 'sparkle icon', node.getText(tree));
    if (words) return void ts.forEachChild(node, visit);
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      const text = node.text.replace(NEUTRAL_RECIPE, '');
      if (HAND_COLOUR.test(text) || PALETTE.test(text)) add(lineOf(node), 'colour', node.text);
      for (const [pattern, name] of DECORATION) if (pattern.test(node.text)) add(lineOf(node), name, node.text);
    }
    if (ts.isJsxText(node) && WORDS.test(node.text)) add(lineOf(node) + (node.text.match(/^\s*\n/) ? 0 : 0), 'text', node.text);
    if (ts.isJsxAttribute(node) && TEXT_PROPS.has(node.name.getText(tree)) && node.initializer) {
      const value = ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer;
      if (value) literalWords(value, add, lineOf);
    }
    if (ts.isJsxExpression(node) && node.expression && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) literalWords(node.expression, add, lineOf);
    if (ts.isCallExpression(node) && /^(?:toast(?:\.\w+)?|setError|setNotice|setMessage)$/.test(node.expression.getText(tree)) && node.arguments[0]) literalWords(node.arguments[0], add, lineOf);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}

/** Words written directly in an expression a person will read, through conditions and templates. */
function literalWords(node, add, lineOf) {
  if (ts.isStringLiteralLike(node)) { if (WORDS.test(node.text)) add(lineOf(node), 'text', node.text); return; }
  if (ts.isTemplateExpression(node)) {
    const words = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join(' ');
    if (WORDS.test(words)) add(lineOf(node), 'text', words);
    return;
  }
  if (ts.isConditionalExpression(node)) { literalWords(node.whenTrue, add, lineOf); literalWords(node.whenFalse, add, lineOf); return; }
  if (ts.isParenthesizedExpression(node)) return literalWords(node.expression, add, lineOf);
  if (ts.isBinaryExpression(node)) {
    const kind = node.operatorToken.kind;
    if ([ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.PlusToken].includes(kind)) literalWords(node.left, add, lineOf);
    if ([ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.PlusToken, ts.SyntaxKind.AmpersandAmpersandToken].includes(kind)) literalWords(node.right, add, lineOf);
  }
}

const only = process.argv.slice(2).filter((value) => !value.startsWith('--'));
const all = [...new Set(SCOPE.flatMap(files))].filter((file) => !SKIP.test(file)).filter((file) => !only.length || only.some((part) => file.includes(part)));
const problems = all.flatMap(check);
if (process.argv.includes('--count')) {
  const per = new Map();
  for (const { file, rule } of problems) { const entry = per.get(file) || { colour: 0, text: 0, other: 0 }; entry[rule in entry ? rule : 'other']++; per.set(file, entry); }
  for (const [file, { colour, text, other }] of [...per].sort((a, b) => (b[1].colour + b[1].text + b[1].other) - (a[1].colour + a[1].text + a[1].other))) console.log(`${String(colour).padStart(4)} colours ${String(text).padStart(4)} texts ${String(other).padStart(4)} other  ${file}`);
} else for (const { file, line, rule, text } of problems) console.log(`${file}:${line}  ${{ colour: 'hand-typed colour', text: 'text outside src/studio/copy', separator: 'words joined by a separator' }[rule] || rule}  ${text}`);
console.log(`${all.length} Studio files checked, ${problems.length} problem${problems.length === 1 ? '' : 's'}.`);
if (problems.length) process.exitCode = 1;
