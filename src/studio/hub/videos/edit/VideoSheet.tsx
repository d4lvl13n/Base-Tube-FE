import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getVideoById } from '../../../../api/video';
import type { ProcessingVideo } from '../../../../hooks/useVideoProcessing';
import type { Channel } from '../../../../types/channel';
import { common } from '../../../copy/common';
import { hubVideos } from '../../../copy/hubVideos';
import { Button, LoadError, Notice, Sheet, Skeleton, toast } from '../../../ui';
import { CreateThumbnail } from '../../assist/CreateThumbnail';
import { Step, StepHeader } from '../../assist/Step';
import { WriteDescription } from '../../assist/WriteDescription';
import type { HubVideo } from '../types';
import { titleOf, type VideoActions } from '../useVideoActions';
import { explain } from '../videoErrors';
import { coverOf } from '../../../video';
import { isPlayable } from '../videoFormat';
import { videoKey } from '../videoWrites';
import { VideoFacts, VideoNotices } from './VideoFacts';
import { VideoFields } from './VideoFields';
import { VideoPreview } from './VideoPreview';
import { useVideoForm } from './useVideoForm';
import { useSaveKeys, useUnsaved } from './useUnsaved';

const words = hubVideos.edit;

/** The panel shows one thing at a time: a question never opens on top of the form. */
type Shown = 'edit' | 'leave' | 'delete' | 'write' | 'thumbnail';

export interface VideoSheetProps {
  id: number;
  open: boolean;
  channel: Channel;
  /** Its row in the list, when it is loaded. */
  row: HubVideo | undefined;
  progress?: ProcessingVideo;
  actions: VideoActions;
  /** Set while closing would lose something. */
  unsaved: React.MutableRefObject<boolean>;
  /** Grows each time Back was held for unsaved changes. */
  held: number;
  onClose: () => void;
}

/** One video beside the list: seen, changed, deleted. */
export function VideoSheet({ id, open, channel, row, progress, actions, unsaved, held, onClose }: VideoSheetProps) {
  const details = useQuery({
    queryKey: videoKey(id),
    queryFn: ({ signal }) => getVideoById(String(id), signal),
    enabled: open,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  // The address can name any video: only one of this channel is opened.
  const own = details.data?.channel_id === channel.id ? (details.data as HubVideo) : undefined;
  // A row can leave the list while its video is open: made private in "Public", for one.
  const known = useRef<HubVideo>();
  const video = row ?? own ?? known.current;
  known.current = video;

  // Its processing ended since it was read: now it has files to play.
  const readyNow = own !== undefined && !isPlayable(own.status) && isPlayable(row?.status);
  const { refetch } = details;
  useEffect(() => { if (readyNow) void refetch(); }, [readyNow, refetch]);

  const form = useVideoForm(video);
  const [shown, setShown] = useState<Shown>('edit');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const show = (next: Shown) => { setProblem(undefined); setShown(next); };
  const edit = () => show('edit');

  useUnsaved(open && form.dirty, unsaved);
  const heldBefore = useRef(held);
  useEffect(() => { if (held !== heldBefore.current) setShown('leave'); }, [held]);

  // What went wrong can be out of sight, above a long description.
  const body = useRef<HTMLDivElement>(null);
  const [refusals, setRefusals] = useState(0);
  useEffect(() => { if (refusals > 0) body.current?.querySelector('[role="alert"]')?.scrollIntoView?.({ block: 'nearest' }); }, [refusals]);
  const refuse = () => { setShown('edit'); setRefusals((count) => count + 1); };

  const leave = () => { unsaved.current = false; onClose(); };
  /** Escape closes what is on top: a step first, then the panel. */
  const close = () => { if (shown !== 'edit') edit(); else if (form.dirty) show('leave'); else leave(); };
  const save = async () => {
    if (busy || !video) return;
    if (!form.check()) { refuse(); return; }
    setBusy(true);
    setProblem(undefined);
    try {
      await actions.save(video, form.changes);
      toast.success(hubVideos.news.saved);
      leave();
    } catch (failure) {
      // What was typed stays: nothing closes before it is saved.
      setProblem(explain(hubVideos.errors.save, failure));
      refuse();
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!video) return;
    setBusy(true);
    setProblem(undefined);
    try {
      await actions.remove([video]);
      leave();
    } catch (failure) {
      setProblem((failure as Error).message);
    } finally {
      setBusy(false);
    }
  };
  useSaveKeys(open && shown === 'edit', () => { if (form.dirty) void save(); });

  const footer = !video ? undefined
    : shown === 'edit' ? (
      <>
        <Button variant="ghost" className="sm:mr-auto" disabled={busy} onClick={() => show('delete')}>{hubVideos.list.deleteVideo}</Button>
        <Button variant="solid" loading={busy} disabled={!form.dirty || form.imageBusy} onClick={() => void save()}>{words.save}</Button>
      </>
    ) : shown === 'leave' ? (
      <>
        <Button disabled={busy} onClick={leave}>{words.discard}</Button>
        <Button variant="solid" loading={busy} onClick={() => void save()}>{words.save}</Button>
      </>
    ) : shown === 'delete' ? (
      <>
        <Button disabled={busy} onClick={edit}>{common.cancel}</Button>
        <Button variant="danger" loading={busy} onClick={() => void remove()}>{hubVideos.remove.action(1)}</Button>
      </>
    ) : undefined;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => { if (!next) close(); }}
      title={video ? titleOf(video) : words.title}
      size="lg"
      locked={busy}
      footer={footer}
    >
      {!video ? (
        details.data ? <Notice tone="warning">{words.elsewhere}</Notice>
          : details.isError ? <LoadError retrying={details.isFetching} onRetry={() => void refetch()}>{words.loadFailed}</LoadError>
          : <SheetSkeleton />
      ) : (
        <div ref={body}>
          {problem && <Notice tone="danger" className="mb-5">{problem}</Notice>}
          <div hidden={shown !== 'edit'} className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-[17rem_1fr]">
              <VideoPreview video={own} failed={details.isError && !own} cover={form.newImage ?? coverOf(video)} />
              <VideoFacts video={video} progress={progress} actions={actions} />
            </div>
            <VideoNotices video={video} progress={progress} actions={actions} />
            <VideoFields form={form} busy={busy} withThumbnail={!video.creator_draft_id} onWrite={() => show('write')} onCreate={() => show('thumbnail')} />
          </div>
          <Step open={shown === 'leave'}>
            <StepHeader title={words.leaveTitle} onBack={edit} />
            <p className="text-st-fg-2">{words.leave}</p>
          </Step>
          <Step open={shown === 'delete'}>
            <StepHeader title={hubVideos.remove.title(1)} onBack={edit} />
            <p className="text-st-fg-2">{hubVideos.remove.one(titleOf(video))}</p>
          </Step>
          <Step open={shown === 'write'}>
            <WriteDescription
              about="video"
              title={form.title}
              description={form.description}
              context={{ channelName: channel.name, channelDescription: channel.description, durationSeconds: video.duration }}
              onUse={({ title, description }) => { if (title !== undefined) form.setTitle(title); if (description !== undefined) form.setDescription(description); }}
              onBack={edit}
            />
          </Step>
          <Step open={shown === 'thumbnail'}>
            <CreateThumbnail videoId={video.id} title={form.title} description={form.description} onUse={form.takeImage} onBack={edit} />
          </Step>
        </div>
      )}
    </Sheet>
  );
}

function SheetSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-[17rem_1fr]">
        <Skeleton className="aspect-video rounded-lg" />
        <div className="space-y-4"><Skeleton className="h-5 w-full" /><Skeleton className="h-4 w-2/3" /></div>
      </div>
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-44 w-full" />
    </div>
  );
}
