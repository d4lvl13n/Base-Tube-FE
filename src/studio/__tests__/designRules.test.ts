import { spawnSync } from 'child_process';
import path from 'path';

/** The rules of DESIGN.md that a machine can check: tokens only, words in the copy files, no raw colours. */
it('every Studio file follows the design rules', () => {
  const run = spawnSync(process.execPath, [path.resolve(__dirname, '../../../scripts/studio-design-check.mjs')], { encoding: 'utf8' });
  expect(`${run.stdout}${run.stderr}`).toMatch(/ 0 problems/);
  expect(run.status).toBe(0);
});
