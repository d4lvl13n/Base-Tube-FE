import React, { useEffect, useState } from 'react';
import { useAddVideoToPass } from '../../../../hooks/usePass';
import { plainApiError } from '../../../../utils/plainApiError';
import { common } from '../../../copy/common';
import { hubErrors } from '../../../copy/hubErrors';
import { hubPasses } from '../../../copy/hubPasses';
import { Button, Notice, Sheet, toast } from '../../../ui';
import { hubError } from '../../hubError';
import { VideoPicker } from './VideoPicker';
import type { ChosenVideo } from './youtube';

const words = hubPasses.add;

/** A video that is already there is refused without a code: only the status (409) says it. */
const refusal = (error: unknown) =>
  plainApiError(error).status === 409 ? hubPasses.picker.alreadyIn : hubError(error, hubErrors.ourSide);

export interface AddVideosProps {
  open: boolean;
  onClose: () => void;
  passId: string;
  /** People who have the pass now: they get the new videos too. Missing when it could not be read. */
  holders?: number;
  taken: ReadonlySet<string>;
}

/** Several videos at once. The server takes them one by one: one that is added leaves the choice, so trying again never sends it twice. */
export function AddVideos({ open, onClose, passId, holders, taken }: AddVideosProps) {
  const { mutateAsync } = useAddVideoToPass();
  const [chosen, setChosen] = useState<ChosenVideo[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  useEffect(() => { if (open) { setChosen([]); setError(undefined); } }, [open]);

  const add = async () => {
    setBusy(true);
    setError(undefined);
    let added = 0;
    for (const video of chosen) {
      const title = video.title.trim();
      const description = video.description?.trim();
      try {
        await mutateAsync({ passId, data: { src_url: video.url, ...(title && { title }), ...(description && { description }) } });
      } catch (reason) {
        setError(words.failed(title || video.url, refusal(reason)));
        break;
      }
      added += 1;
      setChosen((left) => left.filter(({ id }) => id !== video.id));
    }
    setBusy(false);
    if (added) toast.success(words.added(added));
    if (added === chosen.length) onClose();
  };
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      locked={busy}
      title={words.title}
      description={holders === undefined ? hubPasses.videos.info.promise : holders > 0 && words.promise(holders)}
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>{common.cancel}</Button>
          <Button variant="solid" loading={busy} disabled={!chosen.length} onClick={() => void add()}>{words.action(chosen.length)}</Button>
        </>
      }
    >
      {error && <Notice tone="danger" className="mb-5">{error}</Notice>}
      <VideoPicker chosen={chosen} onChange={setChosen} taken={taken} />
    </Sheet>
  );
}
