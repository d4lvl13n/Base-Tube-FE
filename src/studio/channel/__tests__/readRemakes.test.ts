import { readRemakes } from '../readRemakes';
import { readSource, readViews } from '../reportParts';
import { decision, publicAudit, withReview } from '../testing/report';

const read = (audit: unknown) => readRemakes(audit as never);
const experiment = (id: string, priority: number, videoIds: string[] = ['v1']) => ({ id, title: id, hypothesis: '', method: '', priority, videoIds, variantBrief: { thumbnail: `${id} brief` } });

it('merges a suggestion and its test into one card, then adds the other tests by priority', () => {
  const { remakes } = read({ ...publicAudit, experiments: [experiment('late', 3), experiment('exp-1', 2), experiment('early', 1)] });
  expect(remakes.map((remake) => [remake.key, remake.change])).toEqual([
    ['d1', decision.change], ['early', 'early brief'], ['late', 'late brief'],
  ]);
});

it('falls back to the videos of the proof when the test names videos the audit does not carry', () => {
  expect(read({ ...publicAudit, experiments: [experiment('exp-1', 1, ['gone'])] }).remakes[0].videoIds).toEqual(['v1']);
});

it('makes a correction of a suggestion without a test: there is no image to make', () => {
  const { remakes, corrections, nothingWrong } = read(withReview({ decisions: [{ ...decision, experimentId: undefined }] }, { experiments: [] }));
  expect(remakes).toEqual([]);
  expect(corrections.map((row) => row.key)).toEqual(['d1']);
  expect(nothingWrong).toBe(false);
});

it('says nothing is wrong only when the audit looked for problems', () => {
  expect(read(withReview({ decisions: [] }, { experiments: [] })).nothingWrong).toBe(true);
  expect(read({ ...publicAudit, publicReview: undefined, experiments: [] }).nothingWrong).toBe(false);
});

it('asks for the channel numbers only when they are missing, and never for the wrong channel', () => {
  const source = (extra: object) => readSource({ ...publicAudit, ...extra } as never);
  expect(source({})).toMatchObject({ askConnect: true, askSource: false });
  expect(source({ dataMode: 'preview' })).toMatchObject({ askConnect: false, askSource: true });
  expect(source({ analyticsStatus: 'syncing' })).toMatchObject({ syncing: true, askConnect: false, askSource: false });
  expect(source({ connectionStatus: 'mismatched' })).toMatchObject({ mismatched: true, askConnect: false, askSource: false });
  expect(source({ dataMode: 'connected_full', connectionStatus: 'reauth_required' })).toMatchObject({ expired: true, askSource: true });
  expect(source({ mode: 'connected' })).toMatchObject({ askConnect: false, askSource: false });
});

it('leaves out the tabs with nothing to show', () => {
  expect(readViews({ ...publicAudit, mode: 'connected' } as never)).toEqual(['next', 'videos']);
});
