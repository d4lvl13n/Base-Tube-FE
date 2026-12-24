import { studioOperation, studioProject } from '../../../tests/fixtures/studio';
import type { StudioOperationItem, StudioVersion } from '../../../types/thumbnailStudio';
import { failuresOf, firstSlots, gapOf, needsALook, pairGap, pickedOf, progressOf, readChosen, slotsOf } from '../batch';

const NOW = Date.parse('2026-09-26T10:05:00Z');
const project = studioProject({ id: 'p1' });
const item = (over: Partial<StudioOperationItem>): StudioOperationItem => ({ ...studioOperation().items[0], projectId: 'p1', ...over });
const version = (id: string, operationItemId: string | null = null) => ({ id, operationItemId, projectId: 'p1', kind: 'generation' }) as StudioVersion;
const work = (id: string, items: StudioOperationItem[], over = {}) => studioOperation({ id, state: 'running', startedAt: '2026-09-26T10:00:00Z', items, ...over });

it('reads up to three real project ids from the address, each once', () => {
  const id = (last: number) => `22222222-0000-4000-8000-00000000000${last}`;
  expect(readChosen([id(1), 'nope', id(1), id(2), id(3), id(4)].join(','))).toEqual([id(1), id(2), id(3)]);
  expect(readChosen(null)).toEqual([]);
});

it('tells what keeps a video from being made with the others', () => {
  const untitled = studioProject({ id: 'p2' });
  untitled.currentRevision.brief.videoTitle = '  ';
  const unlinked = studioProject({ id: 'p3', youtubeChannelId: null });
  const stranger = studioProject({ id: 'p4', youtubeChannelId: 'channel-two' });
  expect(gapOf(untitled, [untitled])).toBe('title');
  // Its details are enough: a video needs no YouTube link, alone or with others.
  expect(gapOf(unlinked, [unlinked])).toBeNull();
  expect(gapOf(unlinked, [unlinked, project])).toBeNull();
  expect(gapOf(project, [unlinked, project])).toBeNull();
  expect(gapOf(stranger, [project, stranger])).toBe('channel');
  // One that cannot be created anyway neither sets the channel nor counts as another video.
  const untitledStranger = studioProject({ id: 'p5', youtubeChannelId: 'channel-two' });
  untitledStranger.currentRevision.brief.videoTitle = '';
  expect(gapOf(project, [untitledStranger, project])).toBeNull();
  expect(gapOf(unlinked, [untitledStranger, unlinked])).toBeNull();
});

it('tells before anything is priced which ticked videos only have a download', () => {
  const linked = { id: 'a', youtubeChannelId: 'channel-one' };
  const unlinked = { id: 'b', youtubeChannelId: null };
  const stranger = { id: 'c', youtubeChannelId: 'channel-two' };
  expect([linked, unlinked, stranger].map((one) => pairGap(one, [linked, unlinked, stranger]))).toEqual([null, null, 'channel']);
});

describe('the thumbnails ticked for the download', () => {
  const versions = [version('new-b', 'b'), version('new-a', 'a'), version('old')];
  const done = work('op', [item({ id: 'a', state: 'succeeded' }), item({ id: 'b', state: 'succeeded' })], { state: 'succeeded', finishedAt: '2026-09-26T10:04:50Z' });
  it('are the last results, then the one the video uses, then the newest', () => {
    expect(pickedOf({ ...project, versions, selectedVersionId: 'old' }, [done])).toEqual(['new-a', 'new-b']);
    expect(pickedOf({ ...project, versions, selectedVersionId: 'old' }, [])).toEqual(['old']);
    expect(pickedOf({ ...project, versions, selectedVersionId: null }, [])).toEqual(['new-b']);
    // An imported image was not made here: nothing is ticked in the creator's place.
    expect(pickedOf({ ...project, versions: [{ ...version('import'), kind: 'import' }], selectedVersionId: null }, [])).toEqual([]);
  });
  it('are the creator’s own until a newer creation brings its results', () => {
    const own = { ids: ['old', 'gone'], work: 'op' };
    expect(pickedOf({ ...project, versions }, [done], own)).toEqual(['old']);
    expect(pickedOf({ ...project, versions }, [done], { ids: [], work: 'op' })).toEqual([]);
    expect(pickedOf({ ...project, versions }, [done], { ids: ['old'], work: 'before' })).toEqual(['new-a', 'new-b']);
    // The result of a retry belongs to the creation it repairs.
    const again = work('again', [item({ id: 'c', state: 'succeeded', retryOfItemId: 'b' })], { state: 'succeeded', startedAt: '2026-09-26T10:04:55Z' });
    const partial = { ...done, state: 'partial' as const, items: [done.items[0], item({ id: 'b', state: 'failed' })] };
    expect(pickedOf({ ...project, versions: [version('repaired', 'c'), version('new-a', 'a')] }, [partial, again]).sort()).toEqual(['new-a', 'repaired']);
  });
});

it('keeps the place of an image from the click to its arrival', () => {
  const before = { ...project, versions: [version('old')] };
  const running = work('op', [item({ id: 'a', state: 'dispatching' }), item({ id: 'b', state: 'queued' }), item({ id: 'x', projectId: 'other' })]);
  expect(slotsOf(before, [running], NOW).map((slot) => slot.key)).toEqual(['a', 'b', 'old']);
  const finished = { ...running, state: 'succeeded' as const, finishedAt: '2026-09-26T10:04:50Z', items: running.items.map((entry) => ({ ...entry, state: 'succeeded' as const })) };
  // Finished a moment ago, its image is still on the way; then it takes the same place.
  expect(slotsOf(before, [finished], NOW).map((slot) => slot.key)).toEqual(['a', 'b', 'old']);
  const after = slotsOf({ ...before, versions: [version('second', 'b'), version('first', 'a'), version('old')] }, [finished], NOW);
  expect(after.map((slot) => 'version' in slot && slot.version.id)).toEqual(['first', 'second', 'old']);
  // Long after, an image that is not in this project's page of versions leaves no empty place.
  expect(slotsOf(before, [finished], NOW + 3_600_000).map((slot) => slot.key)).toEqual(['old']);
});

it('lists the thumbnails of a finished creation as its project does, and downloads them in that order', () => {
  const made = (id: string, minute: number) => ({ ...version(id), revisionId: 'r1', parentVersionId: null, createdAt: `2026-09-26T09:0${minute}:00Z` }) as StudioVersion;
  // The server gives the newest first; the creator asked for them the other way round.
  const versions = [made('third', 3), made('second', 2), made('first', 1)];
  expect(slotsOf({ ...project, versions }, [], NOW).map((slot) => slot.key)).toEqual(['first', 'second', 'third']);
  expect(pickedOf({ ...project, versions }, [], { ids: ['third', 'first'], work: null })).toEqual(['first', 'third']);
});

it('always shows the ticked thumbnails among the first ones', () => {
  const slots = ['1', '2', '3', '4', '5', '6'].map((id) => ({ key: id, version: version(id) }));
  expect(firstSlots(slots, ['2']).map((slot) => slot.key)).toEqual(['1', '2', '3', '4']);
  expect(firstSlots(slots, ['6']).map((slot) => slot.key)).toEqual(['1', '2', '3', '6']);
  expect(firstSlots(slots, ['4', '6']).map((slot) => slot.key)).toEqual(['1', '2', '4', '6']);
});

describe('failures', () => {
  const lost = (id: string, over: Partial<StudioOperationItem> = {}) => item({ id, state: 'failed', errorCode: 'PROVIDER_RATE_LIMIT', retryable: true, retryMode: 'identical_item', ...over });

  it('are said once per reason, each result with its own retry', () => {
    const [failure, ...rest] = failuresOf('p1', [work('op', [lost('a'), lost('b'), item({ id: 'ok', state: 'succeeded' })], { state: 'partial' })]);
    expect(rest).toHaveLength(0);
    expect(failure.retries.map((entry) => entry.id)).toEqual(['a', 'b']);
  });

  it('offer one retry when it makes the whole group again, and never one for a declined request', () => {
    expect(failuresOf('p1', [work('op', [lost('a', { retryMode: 'new_preparation' }), lost('b', { retryMode: 'new_preparation' })])])[0].retries).toHaveLength(1);
    expect(failuresOf('p1', [work('op', [lost('a', { errorCode: 'GENERATION_DECLINED' })])])[0].retries).toHaveLength(0);
  });

  it('leave once they are tried again', () => {
    const first = work('op', [lost('a'), lost('b')]);
    expect(failuresOf('p1', [first, work('again', [item({ id: 'c', retryOfItemId: 'a' })])])[0].items.map((entry) => entry.id)).toEqual(['b']);
    const group = work('op', [lost('a', { retryMode: 'new_preparation' }), lost('b', { retryMode: 'new_preparation' })]);
    expect(failuresOf('p1', [group, work('again', [item({ id: 'c' })])], { again: { itemId: 'a' } })).toHaveLength(0);
  });
});

it('counts the thumbnails of the work that runs', () => {
  expect(progressOf([work('op', [item({ state: 'succeeded' }), item({ state: 'dispatching' }), item({ state: 'failed' })])])).toEqual({ ready: 1, making: 1, total: 3 });
  expect(progressOf([work('op', [item({ state: 'succeeded' })], { state: 'succeeded' })])).toBeNull();
});

it('points out what to look at: automatic checks when they are on, what an edit had to keep always', () => {
  const checked = (code: string, status: string) => ({ ...version('v'), validation: { status, checks: [{ code, status: 'warning' }] } }) as unknown as StudioVersion;
  expect(needsALook(checked('text_differs', 'checked'), true)).toBe(true);
  expect(needsALook(checked('text_differs', 'checked'), false)).toBe(false);
  expect(needsALook(checked('text_differs', 'unavailable'), true)).toBe(false);
  expect(needsALook(checked('preserve_background', 'unavailable'), false)).toBe(true);
  expect(needsALook(version('v'), true)).toBe(false);
});
