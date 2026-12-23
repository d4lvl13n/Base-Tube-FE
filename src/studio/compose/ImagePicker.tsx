import React, { useEffect, useRef, useState } from 'react';
import { Check, Film, Images, Upload } from 'lucide-react';
import { common } from '../copy/common';
import { compose } from '../copy/compose';
import { Button, cn, Dialog, Field, Input, LoadError, Notice, Select, Skeleton, Spinner, TabPanel, Tabs, Thumb } from '../ui';
import { frameName, IMAGE_TYPES, isSlot, parseSeconds, roomFrom, type Target } from './model';
import type { Composition } from './useComposition';
import { useShelf } from './useImageLibrary';

const text = compose.picker;

export interface ImagePickerProps {
  composition: Composition;
  /** The place to fill; null while closed. */
  target: Target | null;
  onClose: () => void;
  onFiles: (files: File[], target: Target) => void;
  /** Why the last files were refused before being sent. */
  refused?: string;
}

/** One place to choose an image: upload, the creator's own images, a moment of a video. */
export function ImagePicker({ composition, target, onClose, onFiles, refused }: ImagePickerProps) {
  // The title stays while the dialog closes.
  const last = useRef<Target>('a');
  if (target) last.current = target;
  const shown = last.current;
  const { design, busy, failure } = composition;
  const problem = refused || (failure?.in === 'picker' ? failure.text : '');
  const [source, setSource] = useState<'images' | 'video'>('images');
  const video = source === 'video' && shown !== 'logo';
  const panel = <ImagesPanel composition={composition} target={shown} onDone={onClose} onFiles={onFiles} />;
  return (
    <Dialog open={target !== null} onOpenChange={(open) => { if (!open) onClose(); }} size="lg" locked={busy === 'upload' || busy === 'frames'} title={isSlot(shown) ? frameName(design, shown) : compose.logo} bodyClassName="space-y-4">
      {problem && <Notice tone="danger">{problem}</Notice>}
      {shown === 'logo' ? panel : (
        <Tabs label={compose.tools.image} value={video ? 'video' : 'images'} onChange={setSource} items={[{ value: 'images', label: text.images, icon: <Images /> }, { value: 'video', label: text.video, icon: <Film /> }]}>
          <TabPanel value="images" className="pt-4">{panel}</TabPanel>
          <TabPanel value="video" className="pt-4"><VideoPanel composition={composition} target={shown} onDone={onClose} /></TabPanel>
        </Tabs>
      )}
    </Dialog>
  );
}

function ImagesPanel({ composition, target, onDone, onFiles }: { composition: Composition; target: Target; onDone: () => void; onFiles: ImagePickerProps['onFiles'] }) {
  const { design, place, remember, busy } = composition;
  const { items, next, state, error, load } = useShelf('assets');
  useEffect(() => { void load(); }, [load]);
  const room = roomFrom(design, target);
  const current = isSlot(target) ? design[target]?.assetId : design.logo?.assetId;
  const uploading = busy === 'upload';
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className={cn('relative grid aspect-video cursor-pointer place-items-center rounded-lg border border-dashed border-st-line-strong bg-st-fill text-ui-sm font-medium text-st-fg transition-colors duration-150 hover:bg-st-fill-hover has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-st-focus', uploading && 'pointer-events-none')}>
          <span className="flex flex-col items-center gap-1.5">
            {uploading ? <Spinner className="size-5" /> : <Upload aria-hidden="true" className="size-5 text-st-fg-2" />}
            {uploading ? text.uploading : room > 1 ? text.uploadUpTo(room) : text.upload}
          </span>
          <input
            type="file"
            aria-label={room > 1 ? text.uploadUpTo(room) : text.upload}
            accept={IMAGE_TYPES}
            multiple={room > 1}
            disabled={uploading}
            className="absolute inset-0 cursor-pointer opacity-0"
            onChange={(event) => { onFiles(Array.from(event.target.files ?? []), target); event.target.value = ''; }}
          />
        </label>
        {items.map((item) => (
          <button
            key={item.assetId}
            type="button"
            aria-pressed={item.assetId === current}
            title={item.name}
            disabled={uploading}
            onClick={() => {
              remember(item.assetId, { url: item.url, width: item.width, height: item.height });
              place(target, [item.assetId]);
              onDone();
            }}
            className="group/tile relative rounded-lg outline-offset-2 transition-transform duration-150 active:scale-[0.98] aria-pressed:outline aria-pressed:outline-2 aria-pressed:outline-st-fg"
          >
            <Thumb src={item.url} alt={item.name} fit={target === 'logo' ? 'contain' : 'cover'} className="transition-[filter] duration-150 group-hover/tile:brightness-110" />
            {item.assetId === current && <span aria-hidden="true" className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-st-fg text-st-shell"><Check className="size-3.5" strokeWidth={3} /></span>}
          </button>
        ))}
        {state === 'loading' && !items.length && Array.from({ length: 7 }, (_, index) => <Skeleton key={index} className="aspect-video rounded-lg" />)}
      </div>
      {state === 'failed' && <LoadError className="mt-4" onRetry={() => void load()}>{error || text.failed}</LoadError>}
      {next && <div className="mt-4 flex justify-center"><Button size="sm" loading={state === 'loading'} onClick={() => void load(next)}>{common.showMore}</Button></div>}
    </>
  );
}

function VideoPanel({ composition, target, onDone }: { composition: Composition; target: Target; onDone: () => void }) {
  const { design, takeFrames, busy } = composition;
  const { items, next, state, error, load } = useShelf('videos');
  const [videoId, setVideoId] = useState('');
  const [times, setTimes] = useState('');
  const [wrong, setWrong] = useState(false);
  useEffect(() => { void load(); }, [load]);
  const room = roomFrom(design, target);
  const seconds = parseSeconds(times, room);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!seconds) { setWrong(true); return; }
    if (await takeFrames(Number(videoId), seconds, target)) onDone();
  };
  if (state === 'failed') return <LoadError onRetry={() => void load()}>{error || text.videosFailed}</LoadError>;
  if (!items.length) return state === 'ready' ? <p className="py-8 text-center text-ui text-st-fg-2">{text.noVideos}</p> : <div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-14" /><Skeleton className="h-14" /></div>;
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]">
        <div className="min-w-0">
          <p aria-hidden="true" className="mb-1.5 flex min-h-5 items-center text-ui-sm font-medium text-st-fg">{text.videoLabel}</p>
          <Select aria-label={text.videoLabel} value={videoId} onChange={(event) => setVideoId(event.target.value)}>
            <option disabled value="">{text.chooseVideo}</option>
            {items.map((video) => <option key={video.videoId} value={video.videoId}>{video.title}</option>)}
          </Select>
        </div>
        <Field label={text.seconds} info={text.secondsInfo(room)} error={wrong && !seconds ? text.secondsWrong(room) : undefined}>
          <Input inputMode="decimal" value={times} placeholder={text.secondsPlaceholder(room)} onChange={(event) => { setTimes(event.target.value); setWrong(false); }} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="solid" loading={busy === 'frames'} disabled={!videoId || !times.trim()}>{text.addFrames(seconds?.length ?? 1)}</Button>
        {next && <Button variant="ghost" loading={state === 'loading'} onClick={() => void load(next)}>{common.showMore}</Button>}
      </div>
    </form>
  );
}
