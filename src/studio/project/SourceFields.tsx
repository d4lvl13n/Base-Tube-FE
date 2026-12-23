import React, { useEffect, useRef, useState } from 'react';
import { StudioErrorText } from '../../components/pages/CTREngine/components/studio/StudioErrorDetail';
import type { StudioEntryState } from '../../utils/studioEntry';
import { studioVideoId } from '../../utils/studioEntry';
import { useLocation } from 'react-router-dom';
import { brief as briefText } from '../copy/brief';
import { files } from '../copy/files';
import { project as text } from '../copy/project';
import { youtubeLink } from '../create/youtube';
import { Button, Disclosure, Field, ImageField, Input } from '../ui';
import { Paid } from './parts';
import { useWorkspace } from './useWorkspace';

/** Filling the details from what exists: a video, a script, a thumbnail. All of it is free. */
export function SourceFields() {
  const { address, material, data, blocked, go } = useWorkspace();
  const { source, video } = address;
  const location = useLocation();
  const [url, setUrl] = useState(() => { const id = studioVideoId(video) || data.youtubeVideoId; return id ? `https://www.youtube.com/watch?v=${id}` : ''; });
  const field = useRef<HTMLInputElement>(null);
  const { busy, asked, error } = material;
  const problem = (from: 'video' | 'script' | 'image') => (error?.from === from ? <StudioErrorText error={error} /> : undefined);

  // Coming from "Use this video" on Create: that click was the go-ahead, and reading a video is free.
  const chosenOnCreate = Boolean((location.state as { studioEntry?: StudioEntryState } | null)?.studioEntry && source === 'youtube' && studioVideoId(video));
  const read = useRef(false);
  useEffect(() => {
    if (!chosenOnCreate || read.current) return;
    read.current = true;
    go({ video: null });
    void material.readVideo(url);
  }, [chosenOnCreate, go, material, url]);
  useEffect(() => { if (source === 'youtube') field.current?.focus({ preventScroll: true }); }, [source]);
  // A file added there: its details are free too.
  const [added] = useState(() => (location.state as { studioEntry?: StudioEntryState } | null)?.studioEntry?.read);
  const { askFromFile } = material;
  useEffect(() => {
    if (!added || read.current || !source) return;
    read.current = true;
    go({ source: null, tab: 'video' });
    void askFromFile(added);
  }, [added, askFromFile, go, source]);
  const script = data.currentRevision.sourceContext.assets?.find((asset) => asset.kind === 'script');

  const link = youtubeLink(url);
  const [refused, setRefused] = useState(false);
  return (
    <Disclosure summary={text.video.source} defaultOpen={Boolean(source)}>
      <div className="space-y-5">
        <form noValidate className="space-y-2" onSubmit={(event) => { event.preventDefault(); setRefused(!link); if (link && !blocked) void material.readVideo(url.trim()); }}>
          <Field label={text.video.videoLink} error={refused ? text.video.linkIncomplete : undefined}>
            <Input ref={field} type="url" inputMode="url" placeholder={text.video.videoLinkPlaceholder} value={url} onChange={(event) => { setUrl(event.target.value); setRefused(false); }} />
          </Field>
          <Button type="submit" block loading={busy === 'video'} disabled={!url.trim() || blocked}>{busy === 'video' ? text.video.reading : briefText.readVideo}</Button>
          {error?.from === 'video' && <p role="alert" className="text-ui-sm text-st-danger-fg">{problem('video')}</p>}
          {material.video && (
            <Paid secondary buttonClassName="w-full" action={`prepare_brief:youtube:${material.video.operationId}`} label={text.video.suggestDetails} credits={0} onRun={() => void material.askFromVideo()} />
          )}
        </form>
        <ImageField kind="file" accept=".txt,.srt,.vtt" label={text.video.script} action={files.addScript} name={script && (script.name || files.savedFile)} removeLabel={files.remove(text.video.script)} onRemove={() => void material.removeScript()} busy={busy === 'script'} disabled={blocked} error={problem('script')} onFile={(file) => void material.useScript(file)} />
        <ImageField label={text.video.image} action={files.addImage} busy={busy === 'image'} disabled={blocked} error={problem('image')} onFile={(file) => void material.useImage(file)} />
        {asked && <AskAgain action={asked.key} />}
      </div>
    </Disclosure>
  );
}

/** An upload has no button: if its free suggestion was refused, this one asks again. */
function AskAgain({ action }: { action: string }) {
  const { work, material } = useWorkspace();
  if (!work.operation.actions[action] && work.operation.working !== action) return null;
  return <Paid secondary action={action} label={text.video.suggestDetails} workingLabel={text.video.preparing} credits={0} onRun={() => void material.askAgain()} />;
}
