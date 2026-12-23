import React, { useState } from 'react';
import type { StudioErrorInfo } from '../../api/studioErrors';
import { StudioErrorText } from '../../components/pages/CTREngine/components/studio/StudioErrorDetail';
import { channel as copy } from '../copy/channel';
import { common } from '../copy/common';
import { Button, ButtonLink, Dialog, DialogClose, Notice } from '../ui';
import { HandoffChoices, type HandoffChoice } from './HandoffChoices';
import { HandoffReady } from './HandoffReady';
import type { Remake } from './readRemakes';
import { useReport } from './ReportContext';
import type { HandoffResult } from './useHandoff';

const words = copy.handoff;

/** Several videos at once: up to three, each becomes a project to look at before any image is made. */
export function HandoffDialog({ open, onOpenChange, remakes }: { open: boolean; onOpenChange: (open: boolean) => void; remakes: Remake[] }) {
  const { audit, find, handoff } = useReport();
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [style, setStyle] = useState('');
  const [result, setResult] = useState<HandoffResult | null>(null);
  const [failure, setFailure] = useState<StudioErrorInfo | null>(null);

  const titleOf = (experimentId: string) => remakes.find((remake) => remake.experiment.id === experimentId)?.title
    ?? audit.experiments.find((experiment) => experiment.id === experimentId)?.title ?? '';
  const order = [...audit.experiments].sort((a, b) => a.priority - b.priority).map((experiment) => experiment.id);
  const choices: HandoffChoice[] = [...handoff.eligible]
    .sort((a, b) => order.indexOf(a.experimentId) - order.indexOf(b.experimentId))
    .flatMap(({ experimentId, videoIds }) => videoIds.map((videoId) => ({ experimentId, change: titleOf(experimentId), video: find(videoId), format: handoff.formatOf(videoId) })))
    .filter((choice): choice is HandoffChoice => Boolean(choice.video));

  const count = Object.keys(chosen).length;
  const submit = async () => {
    setFailure(null);
    const answer = await handoff.create(Object.entries(chosen).map(([videoId, experimentId]) => ({ videoId, experimentId })), style || undefined);
    if (answer.error) setFailure(answer.error);
    else if (answer.result) setResult(answer.result);
  };
  const change = (next: boolean) => {
    onOpenChange(next);
    if (!next) { setResult(null); setChosen({}); setFailure(null); }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={change}
      size="lg"
      locked={handoff.busy}
      title={result ? words.ready : words.title}
      footer={result ? (
        <>
          <DialogClose asChild><Button variant="ghost">{common.close}</Button></DialogClose>
          {result.projects.length > 1 && (
            <ButtonLink variant="solid" to={`/ai-thumbnails/projects/batch?projects=${result.projects.map((project) => project.id).join(',')}`}>{words.together}</ButtonLink>
          )}
        </>
      ) : (
        <Button variant="primary" disabled={!count} loading={handoff.busy} onClick={() => void submit()}>{words.submit(count)}</Button>
      )}
    >
      {result
        ? <HandoffReady result={result} />
        : <HandoffChoices choices={choices} chosen={chosen} onChosen={setChosen} style={style} onStyle={setStyle} busy={handoff.busy} account={handoff.account} />}
      {failure && <Notice tone="danger" className="mt-4"><StudioErrorText error={failure} /></Notice>}
    </Dialog>
  );
}
