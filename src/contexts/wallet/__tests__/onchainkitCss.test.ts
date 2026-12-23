import { execFileSync } from 'child_process';
import { readFileSync } from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../../../..');
const css = readFileSync(path.join(root, 'src/contexts/wallet/onchainkit.css'), 'utf8');

it('is the installed library, rewritten: run `npm run wallet:css` after updating it', () => {
  expect(() => execFileSync('node', ['scripts/wallet-css.mjs', '--check'], { cwd: root, stdio: 'pipe' })).not.toThrow();
});

it('never outweighs a layout class of the app once a wallet has loaded', () => {
  for (const name of ['flex', 'flex-col', 'hidden', 'grid', 'block', 'w-full', 'p-4']) {
    expect(css).toContain(`:where(.${name}){`);
    expect(css).not.toMatch(new RegExp(`(^|[},])\\s*\\.${name}\\s*[{,]`, 'm'));
  }
});

it('keeps the themes and the classes of the wallet window', () => {
  expect(css).toMatch(/^\.hacker\{--ock-/m);
  expect(css).toMatch(/^\.ock-bg-default\{/m);
});
