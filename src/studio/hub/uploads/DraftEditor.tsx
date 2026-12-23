import React, { useEffect, useRef, useState } from 'react';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { editorHtmlToPlainText } from '../../../utils/descriptionText';
import { Avatar } from '../../ui';
import { useUrlState } from '../../useUrlState';
import { CreateThumbnail } from '../assist/CreateThumbnail';
import { Step } from '../assist/Step';
import { WriteDescription } from '../assist/WriteDescription';
import { Conflict } from './Conflict';
import { DraftFields } from './DraftFields';
import { displayTitle, type TechnicalState } from './draftStatus';
import { FileProblem, FileProgress } from './FileState';
import { PublishBar } from './PublishBar';
import { ThumbnailField } from './ThumbnailField';
import { useFileAction } from './useFileAction';

const STEPS = ['', 'description', 'thumbnail'] as const;
type StepName = (typeof STEPS)[number];

interface DraftEditorProps {
  draft: WorkspaceDraft;
  workspace: DraftWorkspaceApi;
  technical: TechnicalState;
  onDelete: () => void;
}

/**
 * One draft: its file, its details, its publication. Give it the draft's key as its `key`: what
 * was opened or written for one draft must never act on the next one.
 */
export function DraftEditor({ draft, workspace, technical, onDelete }: DraftEditorProps) {
  const { key, record } = draft;
  const { desired, server } = record;
  const [step, setStep] = useUrlState<StepName>('step', '', STEPS);
  const [thumbnailMessage, setThumbnailMessage] = useState<string | null>(null);
  const { channels } = useChannelSelection();
  const channel = channels.find(({ id }) => Number(id) === record.channelId);
  const action = useFileAction(draft, technical, workspace);
  const title = displayTitle(draft);
  const state = { title, technical, action };

  // A step can open from far down the page: it starts at its top.
  const top = useRef<HTMLElement>(null);
  useEffect(() => { if (step && top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView?.(); }, [step]);

  const open = (next: StepName) => setStep(next, { push: true });
  const back = () => setStep('');
  const change = (patch: { title?: string; description?: string }) => { workspace.edit(key, patch); workspace.commit(key); };
  const useImage = (imageUrl: string) => {
    setThumbnailMessage(null);
    void workspace.chooseAiThumbnail(key, imageUrl).then(({ message }) => setThumbnailMessage(message));
  };

  return (
    <section ref={top} aria-label={title} className="min-w-0 scroll-mt-[calc(var(--st-page-sticky)+1rem)]">
      {action.input}
      <div hidden={step !== ''}>
        <div className="mb-6 space-y-3 empty:hidden">
          {draft.runtime.save === 'conflict' && <Conflict draft={draft} workspace={workspace} />}
          <FileProblem {...state} />
        </div>
        {/* Side by side when there is room. When there is not, the reversed wrap puts the image above the words. */}
        <div className="flex flex-wrap-reverse items-end gap-x-8 gap-y-6">
          <div className="min-w-0 grow-[999] basis-80">
            <DraftFields draft={draft} workspace={workspace} onWrite={() => open('description')} />
          </div>
          <div className="min-w-0 grow basis-64 space-y-4">
            <ThumbnailField draft={draft} workspace={workspace} message={thumbnailMessage} onMessage={setThumbnailMessage} onCreate={() => open('thumbnail')} />
            <FileProgress {...state} />
            {channels.length > 1 && channel && (
              <p className="flex items-center gap-2 text-ui-sm text-st-fg-2"><Avatar src={channel.channel_image_url} name={channel.name} className="size-5" /><span className="truncate">{channel.name}</span></p>
            )}
          </div>
        </div>
        <PublishBar draft={draft} workspace={workspace} onDelete={onDelete} />
      </div>
      <Step open={step === 'description'}>
        <WriteDescription
          about="video"
          title={desired.title}
          description={desired.description ?? ''}
          context={{ tags: (desired.tags ?? []).join(', '), channelName: channel?.name, channelDescription: editorHtmlToPlainText(channel?.description) }}
          onUse={change}
          onBack={back}
        />
      </Step>
      <Step open={step === 'thumbnail'}>
        <CreateThumbnail
          // The server can look at the video only once it is processed.
          videoId={server?.playbackReady && server.videoId ? server.videoId : undefined}
          title={desired.title}
          description={desired.description ?? ''}
          onUse={useImage}
          onBack={back}
        />
      </Step>
    </section>
  );
}
