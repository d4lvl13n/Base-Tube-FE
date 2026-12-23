import React, { useEffect, useRef, useState } from 'react';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Button, ButtonLink } from '../../../ui';
import { ChosenVideos } from './ChosenVideos';
import { savedVideos } from './passVideos';
import { ProblemNotice } from './ProblemNotice';
import { SavedVideos } from './SavedVideos';
import { StepFooter } from './StepFooter';
import { videoIdOf, type VideoRow } from './types';
import type { NewPass } from './useNewPass';
import { VideoPicker } from './VideoPicker';

const words = hubCreatePass.videos;

/** Which videos the pass gives. Once the draft is saved they are changed on the pass's own page. */
export function VideosStep({ maker, onNext }: { maker: NewPass; onNext: () => void }) {
  const { form, change, pass, videos, saveProblem } = maker;
  const rows = form.src_urls;
  const [missing, setMissing] = useState(false);
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (missing) alert.current?.focus(); }, [missing]);

  const setRows = (next: (rows: VideoRow[]) => VideoRow[]) => { setMissing(false); change((now) => ({ ...now, src_urls: next(now.src_urls) })); };
  const toggle = (video: VideoRow) => setRows((now) => {
    const id = videoIdOf(video.value);
    const others = now.filter((row) => videoIdOf(row.value) !== id);
    return others.length < now.length ? others : [...now, video];
  });

  if (pass) {
    return (
      <>
        <SavedVideos videos={savedVideos(videos, words.numbered)} action={<ButtonLink size="sm" to={`/creator-hub/passes/${pass.id}`}>{words.edit}</ButtonLink>} />
        <StepFooter><Button variant="solid" onClick={onNext}>{words.next}</Button></StepFooter>
      </>
    );
  }
  return (
    <>
      <div className="space-y-10">
        <VideoPicker rows={rows} onToggle={toggle} onAdd={(row) => setRows((now) => [...now, row])} />
        {rows.length > 0 && <ChosenVideos rows={rows} onChange={setRows} />}
      </div>
      <StepFooter
        status={rows.length > 0 && words.count(rows.length)}
        notice={
          <>
            {saveProblem?.videos && <ProblemNotice title={hubCreatePass.saveFailed} problem={saveProblem} />}
            {missing && <p ref={alert} role="alert" tabIndex={-1} className="text-ui-sm text-st-danger-fg outline-none">{words.needed}</p>}
          </>
        }
      >
        <Button variant="solid" onClick={() => { if (rows.length > 0) onNext(); else setMissing(true); }}>{words.next}</Button>
      </StepFooter>
    </>
  );
}
