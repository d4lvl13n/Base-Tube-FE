import { studioOperation, studioProject } from '../../../tests/fixtures/studio';
import type { StudioAsset, StudioAudit, StudioFinding, StudioVersion } from '../../../types/thumbnailStudio';
import { correctionFor, editChange, editFromOperation, editLimits, editRole, loadEditReviews, openAdvice, saveEditReviews } from '../edits';
import { boardTiles, comparison, mergeVersions, shapeOf, versionLabel } from '../versions';

const version = (id: string, extra: Partial<StudioVersion> = {}): StudioVersion => ({
  id, projectId: 'project', revisionId: 'details', assetId: `asset-${id}`, parentVersionId: null, operationItemId: null,
  kind: 'generation', instruction: null, editing: null, validation: null, outputFormat: 'landscape', createdAt: '2026-09-26T10:00:00Z', ...extra,
});
const ids = (list: StudioVersion[]) => list.map((item) => item.id);

describe('versions', () => {
  it('lists each version once: the first page, the kept one, then older pages', () => {
    const project = { ...studioProject(), versions: [version('c'), version('b')], selectedVersion: version('a') };
    expect(ids(mergeVersions(project, [version('b'), version('a'), version('z')]))).toEqual(['c', 'b', 'a', 'z']);
  });

  it('reads the shape from the image when the version does not say it', () => {
    const asset = { width: 720, height: 1280 } as StudioAsset;
    expect(shapeOf(version('a', { outputFormat: undefined, asset }))).toBe('portrait');
    expect(shapeOf(version('a', { outputFormat: undefined, asset: null }))).toBe('landscape');
  });

  it('names a version by what it is and when it was made', () => {
    const now = new Date('2026-09-26T18:00:00');
    expect(versionLabel({ kind: 'edit', createdAt: '2026-09-26T10:05:00' }, now)).toMatch(/^Edit, .*10:05/);
    expect(versionLabel({ kind: 'generation' }, now)).toBe('Thumbnail');
  });
});

describe('what stands side by side', () => {
  const parent = version('parent');
  const edit = version('edit', { kind: 'edit', parentVersionId: 'parent' });
  const sibling = version('sibling');
  const short = version('short', { outputFormat: 'portrait' });

  it('is an edit with the image it came from', () => {
    const result = comparison({ versions: [edit, sibling, parent], current: edit, opened: true, chosen: [] });
    expect([ids(result.versions), result.pair]).toEqual([['parent', 'edit'], true]);
  });
  it('is a kept image with its latest edit, unless the person opened the image itself', () => {
    const versions = [edit, sibling, parent];
    expect(ids(comparison({ versions, current: parent, opened: false, chosen: [] }).versions)).toEqual(['parent', 'edit']);
    expect(ids(comparison({ versions, current: parent, opened: true, chosen: [] }).versions)).toEqual(['parent', 'sibling']);
  });
  it('is up to three thumbnails created together, all of one shape', () => {
    const versions = [version('1'), short, version('2'), version('3'), version('4'), version('old', { revisionId: 'before' })];
    expect(ids(comparison({ versions, current: versions[0], opened: false, chosen: [] }).versions)).toEqual(['1', '2', '3']);
  });
  it('is what the person chose first, in the order of an edit when it is one', () => {
    const result = comparison({ versions: [edit, sibling, parent], current: sibling, opened: true, chosen: ['edit', 'parent'] });
    expect([ids(result.versions), result.pair]).toEqual([['parent', 'edit'], true]);
  });
});

describe('the board', () => {
  it('shows a finished thumbnail in the place where it was awaited', () => {
    const operation = studioOperation({ state: 'running', startedAt: '2026-09-26T10:00:00Z' });
    const [first] = operation.items;
    operation.items = [{ ...first, id: 'one', state: 'dispatching' }, { ...first, id: 'two', state: 'succeeded', artifact: { kind: 'version', versionId: 'done' } }];
    const tiles = boardTiles([operation], [version('done'), version('older')]);
    expect(tiles.map((tile) => [tile.item?.id, tile.version?.id])).toEqual([['one', undefined], ['two', 'done'], [undefined, 'older']]);
  });
  it('puts a new try in the place of the one that failed, wherever it is', () => {
    const [first] = studioOperation().items;
    const made = { ...studioOperation({ id: 'made', state: 'failed', startedAt: '2026-09-26T10:00:00Z' }), items: ['one', 'two'].map((id) => ({ ...first, id, state: 'failed' as const })) };
    const again = { ...studioOperation({ id: 'again', state: 'succeeded', startedAt: '2026-09-26T10:05:00Z' }), items: [{ ...first, id: 'new', state: 'succeeded' as const, retryOfItemId: 'two', artifact: { kind: 'version' as const, versionId: 'done' } }] };
    const seen = (links = {}) => boardTiles([again, made], [version('done')], links).map((tile) => tile.item?.id);
    expect(seen()).toEqual(['one', 'new']);
    again.items[0].retryOfItemId = null as never;
    expect(seen()).toEqual(['new', 'one', 'two']);
    expect(seen({ again: { itemId: 'two' } })).toEqual(['one', 'new']);
    // A failed preparation is made again as a whole.
    made.items.forEach((item) => { item.retryMode = 'new_preparation'; });
    expect(seen({ again: { itemId: 'one' } })).toEqual(['new']);
  });
  it('keeps the order they were asked in when their work is forgotten, the latest creation first', () => {
    const older = [version('two', { createdAt: '2026-09-26T10:01:00Z' }), version('one', { createdAt: '2026-09-26T10:00:00Z' })];
    const later = version('new', { createdAt: '2026-09-26T12:00:00Z' });
    expect(boardTiles([], [later, ...older]).map((tile) => tile.version?.id)).toEqual(['new', 'one', 'two']);
  });

  it('leaves edits and audits out', () => {
    const edit = studioOperation({ state: 'running' });
    edit.items = [{ ...edit.items[0], action: 'edit' }];
    expect(boardTiles([edit], [])).toEqual([]);
  });
});

describe('edits', () => {
  beforeEach(() => sessionStorage.clear());

  it('remembers what was asked after a reload, and ignores what it cannot read', () => {
    const review = { versionId: 'a', request: { kind: 'background' as const, text: 'Dark blue', preserve: ['style' as const] } };
    saveEditReviews('alice', 'project', { work: review });
    expect(loadEditReviews('alice', 'project')).toEqual({ work: review });
    expect(loadEditReviews('bob', 'project')).toEqual({});
    sessionStorage.setItem('thumbnail-studio:edit-reviews:v1:alice:project', JSON.stringify({ good: review, bad: { versionId: 'a', request: { kind: 'other', text: 1 } } }));
    expect(loadEditReviews('alice', 'project')).toEqual({ good: review });
    saveEditReviews('alice', 'project', {});
    expect(sessionStorage.getItem('thumbnail-studio:edit-reviews:v1:alice:project')).toBeNull();
  });

  it('reads the change of an edit from the work itself', () => {
    const operation = studioOperation({ state: 'running' });
    const [item] = operation.items;
    const of = (patch: object) => editFromOperation({ ...operation, items: [{ ...item, ...patch } as typeof item] });
    expect(of({ action: 'overlay', input: { sourceVersionId: 'a', text: 'NEW' } })).toEqual({ versionId: 'a', request: { kind: 'overlay', text: 'NEW' } });
    expect(of({ action: 'edit', input: { sourceVersionId: 'a', instruction: 'Fix it', selectedFindingIds: ['one'] } })?.request.kind).toBe('correction');
    expect(of({ action: 'audit' })).toBeNull();
  });

  it('says the change in one line', () => {
    expect(editChange({ kind: 'headline', text: 'NEW' })).toBe('New text: “NEW”');
    expect(editChange({ kind: 'overlay', text: ' ' })).toBe('Removing the text');
    expect(editChange({ kind: 'framing', text: 'Closer' })).toBe('Closer');
  });

  it('says what an edit keeps: the words of this very image, not the ones of the project', () => {
    const { brief } = studioProject().currentRevision;
    const free = { ...brief, text: { mode: 'suggest' as const, value: '' }, logoAssetId: null, rules: { faces: 'allow' as const, logos: 'allow' as const, prices: 'allow' as const, additional: [] } };
    expect(editLimits(free, null, { kind: 'background', text: 'Blue' })).toBe('');
    const strict = { ...free, text: { mode: 'exact' as const, value: 'WOW' }, logoAssetId: 'logo', rules: { ...free.rules, prices: 'forbid' as const, additional: ['No red arrows'] } };
    expect(editLimits(strict, 'ONE BRIDGE', { kind: 'background', text: 'Blue' })).toBe('Keeps the text “ONE BRIDGE” and your logo. No prices. No red arrows.');
    expect(editLimits(strict, 'ONE BRIDGE', { kind: 'headline', text: 'NEW' })).toBe('Keeps your logo. No prices. No red arrows.');
  });

  it('knows which button of the editor asked, so only that one waits', () => {
    expect(editRole({ kind: 'background', text: 'A beach' })).toBe('change');
    expect(editRole({ kind: 'headline', text: 'WOW' })).toBe('write');
    expect(editRole({ kind: 'overlay', text: '' })).toBe('remove');
    expect(editRole({ kind: 'correction', text: 'More contrast' })).toBeNull();
  });

  it('carries the advice still open to an edited version, less the fixes made', () => {
    const finding = (proposedChange: string) => ({ code: proposedChange, proposedChange, preserve: [] }) as unknown as StudioFinding;
    const audit = { id: 'audit', versionId: 'a', result: { findings: [finding('More contrast'), finding('Fewer words')] } } as unknown as StudioAudit;
    const a = version('a');
    const b = version('b', { kind: 'edit', parentVersionId: 'a', instruction: 'More contrast\nPreserve: the face.' });
    const c = version('c', { kind: 'edit', parentVersionId: 'b', instruction: 'Fewer words' });
    expect(openAdvice(b, [c, b, a], [audit])?.findings.map((item) => item.proposedChange)).toEqual(['Fewer words']);
    expect(openAdvice(c, [c, b, a], [audit])).toBeNull();
    expect(openAdvice(a, [c, b, a], [audit])).toBeNull();
  });

  it('turns the chosen fixes of an audit into one instruction', () => {
    const fix = { id: 'one', category: 'readability', severity: 'must_fix', observation: '', creatorImpact: '', proposedChange: 'Make text larger', preserve: ['the subject'], evidence: 'visible', editable: true } as const;
    expect(correctionFor([{ ...fix, preserve: ['the subject'] }, { ...fix, id: 'two', proposedChange: 'Darker sky', preserve: [] }])).toBe('Make text larger Preserve: the subject.\nDarker sky');
  });
});
