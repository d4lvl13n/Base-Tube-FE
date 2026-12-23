import { useEffect, useRef, useState } from 'react';
import type { ThumbnailEditVersion } from '../../components/common/PreciseThumbnailEditor';
import type { ThumbnailEditing } from '../../types/thumbnail';
import { ctrApi } from '../../api/ctr';
import { editor } from '../copy/editor';
import { preciseEditInstruction, REMOVE_TEXT_INSTRUCTION, type ThumbnailEditTarget } from './editInstructions';

const text = editor.local;
type LocalVersion = ThumbnailEditVersion & { parent?: number };
export interface LocalEdits {
  initial: ThumbnailEditVersion;
  onRefine: (version: ThumbnailEditVersion, instruction: string) => Promise<ThumbnailEditVersion>;
  onChange: (version: ThumbnailEditVersion) => void;
  disabled: boolean;
}

/**
 * The versions of one image on the video upload page. They live here, not on the server:
 * each edit adds one, and going back never removes the others.
 */
export function useLocalEdits({ initial, onRefine, onChange, disabled }: LocalEdits) {
  const [versions, setVersions] = useState<LocalVersion[]>([initial]);
  const [index, setIndex] = useState(0);
  /** The separate text layer of the chosen version, with the changes not applied yet. */
  const [layer, setLayer] = useState(initial.editing);
  const [instruction, setInstruction] = useState('');
  const [words, setWords] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const select = (next: number) => { setIndex(next); onChange(versions[next]); setError(''); setLayer(versions[next].editing); setWords(''); };
  const add = (version: ThumbnailEditVersion, nextLayer: ThumbnailEditing | undefined) => {
    setVersions((previous) => [...previous, { ...version, parent: index }]);
    setIndex(versions.length);
    setLayer(nextLayer);
    onChange(version);
  };
  const run = async (work: () => Promise<void>, fallback: string) => {
    inFlight.current = true; setBusy(true); setError('');
    try { await work(); } catch (problem: any) {
      if (mounted.current) setError(problem.response?.data?.error?.message || problem.message || fallback);
    } finally { inFlight.current = false; if (mounted.current) setBusy(false); }
  };

  const edit = async (target: ThumbnailEditTarget, asked: string, removeText = false) => {
    if (inFlight.current || disabled || (!removeText && !asked.trim())) return;
    const request = removeText ? REMOVE_TEXT_INSTRUCTION : preciseEditInstruction(target, asked);
    const source = versions[index];
    await run(async () => {
      // The text layer is drawn over a clean image: the AI changes that image, never the text on it.
      const clean = source.editing ? { ...source, imageUrl: source.editing.baseImageUrl, id: source.editing.baseThumbnailId, conversation: undefined } : source;
      let pendingLayer: ThumbnailEditing | undefined;
      let result = await onRefine(clean, request + (source.editing ? '\nKeep this as a clean base image. Do not add a headline, caption or typography.' : ''));
      if (source.editing && result.id) {
        const next = { ...source.editing, baseThumbnailId: Number(result.id), baseImageUrl: result.imageUrl };
        try {
          const composed = await ctrApi.applyFinalAdjustments(next);
          result = { ...result, imageUrl: composed.thumbnailUrl, id: composed.id, shareUrl: composed.shareUrl, editing: composed.editing };
        } catch {
          pendingLayer = next;
          result = { ...result, editing: { ...next, textPlan: { ...next.textPlan, headline: '', subhead: '' } } };
          if (mounted.current) setError(text.textLost);
        }
      }
      if (!result.imageUrl) throw new Error(text.noImage);
      if (!mounted.current) return;
      add(result, pendingLayer || result.editing);
      setInstruction(''); setWords('');
    }, text.failed);
  };

  const applyLayer = async (removeText = false) => {
    const { editing } = versions[index];
    if (!layer || !editing || inFlight.current || disabled) return;
    await run(async () => {
      const result = await ctrApi.applyFinalAdjustments({
        ...layer,
        baseThumbnailId: editing.baseThumbnailId,
        baseImageUrl: editing.baseImageUrl,
        textPlan: removeText ? { ...layer.textPlan, headline: '', subhead: '' } : layer.textPlan,
      });
      if (!result.thumbnailUrl || !result.editing) throw new Error(text.noAdjustment);
      if (!mounted.current) return;
      add({ imageUrl: result.thumbnailUrl, id: result.id, shareUrl: result.shareUrl, editing: result.editing }, result.editing);
    }, text.adjustmentFailed);
  };

  return { versions, index, select, layer, setLayer, instruction, setInstruction, words, setWords, busy, error, edit, applyLayer };
}
