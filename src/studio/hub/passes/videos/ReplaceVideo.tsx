import React, { useState } from 'react';
import { useReplacePassVideo } from '../../../../hooks/useCreatorBusiness';
import { plainApiError } from '../../../../utils/plainApiError';
import { common } from '../../../copy/common';
import { hubPasses } from '../../../copy/hubPasses';
import { Button, Notice, Sheet, toast } from '../../../ui';
import { VideoPicker } from './VideoPicker';
import type { ChosenVideo } from './youtube';

const words = hubPasses.replace;

export interface ReplaceVideoProps {
  passId: string;
  video: { videoId: string; title: string };
  taken: ReadonlySet<string>;
  onClose: () => void;
}

/** Another video in the place of this one. The holders get it at once. */
export function ReplaceVideo({ passId, video, taken, onClose }: ReplaceVideoProps) {
  const replace = useReplacePassVideo();
  const [[next], setChosen] = useState<ChosenVideo[]>([]);
  const submit = () => replace.mutate(
    { passId, videoId: video.videoId, srcUrl: next.url, title: next.title.trim() || undefined },
    { onSuccess: () => { toast.success(words.done); onClose(); } },
  );
  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      locked={replace.isPending}
      title={words.title(video.title)}
      footer={
        <>
          <Button disabled={replace.isPending} onClick={onClose}>{common.cancel}</Button>
          <Button variant="solid" loading={replace.isPending} disabled={!next} onClick={submit}>{words.action}</Button>
        </>
      }
    >
      {replace.isError && <Notice tone="danger" className="mb-5">{plainApiError(replace.error, words.failed).message}</Notice>}
      <VideoPicker one chosen={next ? [next] : []} onChange={setChosen} taken={taken} />
    </Sheet>
  );
}
