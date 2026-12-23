/**
 * Writes src/contexts/wallet/onchainkit.css from the stylesheet of @coinbase/onchainkit.
 *
 * That file is a whole compiled Tailwind: a reset, then `.flex-col`, `.hidden`, `.p-4`… It loads
 * after ours, the first time a wallet is needed, and from then on beat every responsive class of
 * the app (`flex-col lg:flex-row` stayed a column). Here its reset is gone, ours is the same, and
 * its shared classes weigh nothing (`:where`): they still dress the wallet window and never win
 * over ours. Its themes and its own `ock-` classes are untouched.
 *
 * Run `npm run wallet:css` after updating the library; a test fails until then.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const postcss = require('postcss');

export const TARGET = fileURLToPath(new URL('../src/contexts/wallet/onchainkit.css', import.meta.url));
const HEADER = '/* Written by scripts/wallet-css.mjs from @coinbase/onchainkit. Do not edit: run `npm run wallet:css`. */\n';

const PSEUDO_ELEMENT = /::[\w-]+(\([^)]*\))?$/;
const weightless = (selector) => {
  const [end = ''] = selector.match(PSEUDO_ELEMENT) ?? [];
  return `:where(${end ? selector.slice(0, -end.length) : selector})${end}`;
};
const inKeyframes = (rule) => rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name);

export function walletCss(source) {
  const root = postcss.parse(source);
  root.walkRules((rule) => {
    if (inKeyframes(rule)) return;
    const isTheme = rule.nodes.some((node) => node.prop?.startsWith('--ock-'));
    const isOwn = /(^|[^\w])ock-/.test(rule.selector);
    if (isTheme || isOwn) return;
    const classes = rule.selectors.filter((selector) => selector.includes('.'));
    if (!classes.length) rule.remove();
    else rule.selectors = classes.map(weightless);
  });
  root.walkAtRules((rule) => { if (rule.nodes && !rule.nodes.length) rule.remove(); });
  return HEADER + root.toString().replace(/}(?=[^}])/g, '}\n') + '\n';
}

export const librarySource = () => readFileSync(require.resolve('@coinbase/onchainkit/styles.css'), 'utf8');

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const next = walletCss(librarySource());
  if (process.argv.includes('--check')) {
    if (readFileSync(TARGET, 'utf8') !== next) { console.error('The wallet styles are out of date. Run `npm run wallet:css`.'); process.exit(1); }
  } else writeFileSync(TARGET, next);
}
