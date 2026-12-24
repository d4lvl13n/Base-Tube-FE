import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { downloadStudioBlob, thumbnailStudioApi as api } from '../../api/thumbnailStudio';
import { invalidateStudioProjectLists, studioProjectKey } from '../../hooks/useStudioProject';
import { activeDesign, emptyDesign, slots, type Design, type Gallery, type Library, type Output, type RenderRequest, type Template } from '../../types/studioComposition';
import { compose } from '../copy/compose';
import { fileName } from '../fileName';
import { toast } from '../ui';
import { errorText, isComplete, isUntouched, presentLayer, variantsFor, withImages, type Layer, type Target } from './model';
import { clearRecovery, loadRecovery, saveRecovery } from './recovery';
import { useDesignPreview } from './useDesignPreview';
import { useHistory } from './useHistory';
import { useShelf } from './useImageLibrary';
import { useLayerMedia } from './useLayerMedia';

/** One step of the work: the design, the saved version it continues, the template it started from. `piece` tells one new composition from the next. */
interface Work { design: Design; version?: string; template: string; piece?: number }
export type Busy = keyof typeof compose.busy | null;
/** An error stays where the action was: on the page, or in the image picker. */
export interface Failure { text: string; in: 'page' | 'picker' }

export function useComposition(account: string, opened?: string) {
  const client = useQueryClient();
  const [recovered] = useState(() => loadRecovery(account, opened));
  const start = (): Work => (recovered ? { design: recovered.design, version: recovered.version, template: recovered.template } : { design: emptyDesign(), version: opened, template: '' });
  const history = useHistory<Work>(() => (opened ? { design: emptyDesign(), version: opened, template: '' } : start()));
  const { design: draft, version, template } = history.value;
  const [name, setName] = useState(recovered?.name ?? '');
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [gallery, setGallery] = useState<Gallery>();
  const [origin, setOrigin] = useState<Library['opened']>();
  const [fonts, setFonts] = useState<string[]>(['condensed', 'sans', 'serif', 'mono']);
  const [reading, setReading] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [readError, setReadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [selected, select] = useState<Layer>('a');
  const [busy, setBusy] = useState<Busy>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const templates = useShelf('templates');
  const putTemplates = templates.put;
  const inFlight = useRef(false);
  const mounted = useRef(false);
  const pending = useRef({ data: '', key: '' });
  const pieces = useRef(0);

  const design = activeDesign(draft);
  const signature = JSON.stringify(design);
  const complete = isComplete(design);
  const dirty = !version || signature !== saved[version];
  const preview = useDesignPreview(signature, complete);
  const media = useLayerMedia([...slots.map((slot) => design[slot]?.assetId ?? ''), design.logo?.assetId ?? '', ...(gallery?.outputs.map((output) => output.assetId) ?? [])]);

  useEffect(() => {
    let current = true;
    mounted.current = true;
    setReading('loading');
    api
      .designLibrary({ include: 'templates', versionId: opened })
      .then((value) => {
        if (!current) return;
        setFonts(value.fonts);
        putTemplates(() => value.templates, value.nextPage);
        if (value.design && opened) {
          setOrigin(value.opened);
          const base = value.design;
          setSaved((was) => ({ ...was, [opened]: JSON.stringify(base) }));
          history.reset({ design: base, version: opened, template: '' });
          if (recovered) history.set(start);
        }
        setReading('ready');
      })
      .catch((problem) => {
        if (!current) return;
        setReadError(errorText(problem));
        setReading('failed');
      });
    return () => { current = false; mounted.current = false; };
    // The history's functions never change; `recovered` is read once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, attempt, putTemplates]);

  const readable = reading === 'ready' || (reading === 'failed' && !opened);
  useEffect(() => {
    if (!readable) return;
    if (dirty && !isUntouched(draft)) saveRecovery(account, opened, { design: draft, version, name, template });
    else clearRecovery(account, opened);
  }, [readable, dirty, draft, version, name, template, account, opened]);

  const change = (next: (design: Design) => Design, tag?: string) => {
    setFailure((was) => (was?.in === 'page' ? null : was));
    history.set((work) => {
      const changed = next(work.design);
      return changed === work.design ? work : { ...work, design: changed };
    }, tag);
  };
  const patch = (part: Partial<Design>, tag?: string) => change((was) => ({ ...was, ...part }), tag);

  /** One request at a time. Resolves to whether it worked. */
  async function run(kind: NonNullable<Busy>, place: Failure['in'], action: () => Promise<void>): Promise<boolean> {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(kind);
    setFailure(null);
    try {
      await action();
      return true;
    } catch (problem) {
      if (mounted.current) setFailure({ text: errorText(problem), in: place });
      return false;
    } finally {
      inFlight.current = false;
      if (mounted.current) setBusy(null);
    }
  }
  /** The same request keeps its key, so a retry after a lost answer is never done twice. */
  const keyFor = (body: unknown) => {
    const data = JSON.stringify(body);
    if (pending.current.data !== data) pending.current = { data, key: crypto.randomUUID() };
    return pending.current.key;
  };

  const place = (target: Target, ids: string[]) => {
    change((was) => withImages(was, target, ids));
    select(target);
  };
  const upload = (files: File[], target: Target, from: Failure['in'] = 'picker') =>
    run('upload', from, async () => {
      const ids: string[] = [];
      for (const file of files) {
        const item = await api.upload(file, target === 'logo' ? 'logo' : 'source_image');
        ids.push(item.id);
        media.remember(item.id, { url: item.url, width: item.width ?? undefined, height: item.height ?? undefined });
      }
      if (mounted.current) place(target, ids);
    });
  const takeFrames = (videoId: number, seconds: number[], target: Target) =>
    run('frames', 'picker', async () => {
      const body = { videoId, seconds };
      const value = await api.frames({ ...body, requestKey: keyFor(body) });
      pending.current.data = '';
      if (mounted.current) place(target, value.assetIds);
    });

  const save = (three: boolean) => {
    if (!complete) return;
    const payload = {
      changes: design,
      ...(version ? { versionId: version } : { title: name.trim(), ...(template ? { templateId: template } : {}) }),
      ...(three ? { variants: variantsFor(design) } : {}),
    };
    const request: RenderRequest = { ...payload, requestKey: keyFor(payload) };
    void run('save', 'page', async () => {
      const result = await api.compose(request);
      pending.current.data = '';
      if (!mounted.current) return;
      invalidateStudioProjectLists(client, account);
      void client.invalidateQueries({ queryKey: studioProjectKey(result.projectId, account) });
      setGallery(result);
      // The server names the project after its text when no name was typed.
      if (!version) setName((was) => was.trim() || design.title.text.trim());
      setSaved((was) => ({ ...was, ...Object.fromEntries(result.outputs.map((output) => [output.versionId, JSON.stringify(output.design)])) }));
      const [first] = result.outputs;
      // A change made while it was saving stays, on top of the new version.
      const { piece } = history.value;
      const kept = (work: Work): Work => ({ ...work, version: first.versionId, template: '', ...(JSON.stringify(activeDesign(work.design)) === signature ? { design: first.design } : {}) });
      if (version) history.set((work) => (work.piece === piece ? kept(work) : work));
      // Undoing past the first save stays in the project it made: every step of this work belongs to it.
      else history.amend((work) => (work.piece === piece && !work.version ? kept(work) : work));
      toast.success(compose.savedCount(result.outputs.length));
    });
  };
  const open = (output: Output) => {
    setFailure(null);
    history.set((work) => ({ ...work, design: output.design, version: output.versionId, template: '' }));
  };
  /** A template, or a blank design. Either one starts a new project; undo brings the old work back. */
  const startFrom = (source: Template | null) => {
    setGallery(undefined);
    setFailure(null);
    if (version) setName('');
    select('a');
    history.set(() => ({ design: source?.design ?? emptyDesign(), version: undefined, template: source?.templateId ?? '', piece: (pieces.current += 1) }));
  };
  const saveTemplate = (title: string) => {
    if (!version || dirty || !title.trim()) return Promise.resolve(false);
    return run('template', 'page', async () => {
      const kept = await api.saveTemplate(version, title.trim());
      templates.put((items) => [kept, ...items.filter((item) => item.templateId !== version)]);
      void client.invalidateQueries({ queryKey: ['thumbnail-studio', account, 'templates'] });
      toast.success(compose.templateSaved);
    });
  };
  const download = () => {
    if (!version || dirty) return;
    void run('export', 'page', async () => downloadStudioBlob(await api.exportVersion(version, 'jpeg', 'youtube'), fileName(name.trim() || design.title.text.trim(), 'jpg')));
  };

  return {
    reading, readError, readable, reread: () => setAttempt((count) => count + 1),
    draft, design, complete, dirty, version, template, name, setName, fonts, templates,
    variants: variantsFor(design),
    currentTemplate: templates.items.find((item) => item.templateId === version),
    selected: presentLayer(design, selected), select,
    change, patch, place, upload, takeFrames, save, open, startFrom, saveTemplate, download,
    undo: history.undo, redo: history.redo, canUndo: history.canUndo, canRedo: history.canRedo,
    gallery, projectId: version ? gallery?.projectId ?? origin?.projectId : undefined,
    /** A thumbnail opened as it is, one image, is no design to start others from. */
    composed: version !== opened || !origin || origin.kind === 'composition',
    preview, mediaOf: media.mediaOf, remember: media.remember,
    busy, failure, clearFailure: () => setFailure(null),
    untouched: isUntouched(draft) && !version,
  };
}
export type Composition = ReturnType<typeof useComposition>;
