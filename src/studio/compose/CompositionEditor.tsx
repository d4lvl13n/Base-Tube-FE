import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Slot } from '../../types/studioComposition';
import { compose } from '../copy/compose';
import { useWholeWindow } from '../shell/AppFrame';
import { Button, ButtonLink, cn, LoadError, Notice, Page, Skeleton } from '../ui';
import { ComposeHeader } from './ComposeHeader';
import { ImagePicker } from './ImagePicker';
import { LayerControls } from './LayerControls';
import { Layers } from './Layers';
import { roomFrom, type Target } from './model';
import { SavedVersions } from './SavedVersions';
import { PhoneSize, Stage } from './Stage';
import { Toolbar } from './Toolbar';
import { useTemplateInAddress } from './templates';
import { useComposition } from './useComposition';
import { useUndoKeys } from './useHistory';
import { common } from '../copy/common';

/** A small image editor: the thumbnail, five tools, the layers. Nothing here costs credits. */
export function CompositionEditor({ account, initialVersion }: { account: string; initialVersion?: string }) {
  const composition = useComposition(account, initialVersion);
  const { design, select, busy, failure, preview, reading, readable, readError, reread, upload, undo, redo } = composition;
  const opening = useTemplateInAddress(composition);
  const [target, setTarget] = useState<Target | null>(null);
  const [phoneSize, setPhoneSize] = useState(false);
  const [large, setLarge] = useState(false);
  // The video stays open between two visits to the picker: its other moments can fill other places.
  const [film, setFilm] = useState<File | null>(null);
  const [refused, setRefused] = useState('');
  const textField = useRef<HTMLInputElement>(null);
  useUndoKeys({ undo, redo, enabled: readable && !target });
  useWholeWindow(large);
  useEffect(() => {
    if (!large) return;
    // An open menu or window takes the key first, and says so.
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented) setLarge(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [large]);

  const pick = useCallback((next: Target) => { setRefused(''); setPhoneSize(false); setTarget(next); }, []);
  const editText = () => {
    select('text');
    // The field appears with the selection.
    requestAnimationFrame(() => { textField.current?.focus(); textField.current?.select(); });
  };
  const receive = async (files: File[], to: Target) => {
    if (!files.length) return;
    const room = roomFrom(design, to);
    if (files.length > room) { setRefused(compose.picker.tooMany(room)); return; }
    setRefused('');
    if (await upload(files, to, target ? 'picker' : 'page')) setTarget(null);
  };
  const openFilm = (next: File, to: Slot) => { setFilm(next); pick(to); };

  if (reading === 'failed' && initialVersion) {
    return (
      <Page width="narrow">
        <h1 className="mb-6 text-display font-semibold text-st-fg">{compose.title}</h1>
        <LoadError onRetry={reread}>{readError || compose.loadFailed}</LoadError>
        <ButtonLink to="/ai-thumbnails/projects/compose" variant="ghost" className="mt-3">{compose.startNew}</ButtonLink>
      </Page>
    );
  }
  if (opening || (reading === 'loading' && initialVersion)) return <EditorSkeleton />;
  const problem = failure?.in === 'page' && failure.text;
  return (
    <Page width="full" className={cn('mx-auto', !large && 'max-w-[110rem]')}>
      <ComposeHeader composition={composition} />
      <div className="grid items-start gap-x-6 gap-y-4 xl:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="sticky top-[var(--st-page-sticky)] z-10 -mx-4 space-y-2 bg-st-surface px-4 pb-2 sm:-mx-6 sm:px-6 md:pt-2 xl:static xl:mx-0 xl:bg-transparent xl:p-0">
          <div className={cn('mx-auto max-w-[calc(42dvh*16/9)]', large ? 'md:max-w-[calc(64dvh*16/9)] xl:max-w-[calc((100dvh-9.5rem)*16/9)]' : 'md:max-w-[calc(52dvh*16/9)] xl:max-w-[calc((100dvh-14rem)*16/9)]')}>
            {phoneSize ? <PhoneSize composition={composition} /> : <Stage composition={composition} onPick={pick} onFiles={receive} onFilm={openFilm} onEditText={editText} />}
          </div>
          <Toolbar composition={composition} phoneSize={phoneSize} onPhoneSize={setPhoneSize} large={large} onLarge={setLarge} onPick={pick} onEditText={() => { setPhoneSize(false); editText(); }} />
          {refused && !target && <Notice tone="danger">{refused}</Notice>}
          {problem && <Notice tone="danger">{problem}</Notice>}
          {preview.error && <Notice tone="danger" title={compose.previewFailed} action={<Button size="sm" onClick={preview.retry}>{common.retry}</Button>}>{preview.error}</Notice>}
          <SavedVersions composition={composition} />
        </div>
        <aside aria-label={compose.layers} className="space-y-4 rounded-2xl bg-st-raised p-3">
          <Layers composition={composition} onPick={pick} />
          <div className="border-t border-st-line px-2 pb-2 pt-4 empty:hidden"><LayerControls composition={composition} onPick={pick} textField={textField} /></div>
        </aside>
      </div>
      <ImagePicker composition={composition} target={target} onClose={() => { setTarget(null); composition.clearFailure(); }} onFiles={receive} refused={refused} film={film} onFilm={setFilm} />
      <p role="status" className="sr-only">{busy ? compose.busy[busy] : ''}</p>
    </Page>
  );
}

/** The place of the canvas, the tools and the layers while a saved design loads. */
export function EditorSkeleton() {
  return (
    <Page width="full" className="mx-auto max-w-[110rem]">
      <p role="status" className="sr-only">{common.loading}</p>
      <Skeleton className="mb-5 h-10 w-56" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="space-y-2">
          <Skeleton className="mx-auto aspect-video w-full rounded-xl xl:max-w-[calc((100dvh-14rem)*16/9)]" />
          <Skeleton className="mx-auto h-9 w-80 max-w-full" />
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </Page>
  );
}
