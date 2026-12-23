import React from 'react';
import { RectangleHorizontal, RectangleVertical } from 'lucide-react';
import { StudioErrorText } from '../../components/pages/CTREngine/components/studio/StudioErrorDetail';
import { isStudioTerminal } from '../../hooks/useStudioOperation';
import type { StudioAction } from '../../types/thumbnailStudio';
import { ImageFields, StoryFields, StyleTray } from '../brief/BriefFields';
import { DropZones } from '../brief/DropZones';
import { AddMenu, ReferenceTiles } from '../brief/ReferenceTiles';
import { brief as briefText } from '../copy/brief';
import { create as createText } from '../copy/create';
import { project as text } from '../copy/project';
import { CreateOptions } from '../create/CreateAction';
import { brokenYoutubeLink, youtubeLink } from '../create/youtube';
import { Button, Disclosure, Field, Notice, Segmented, Textarea, Working } from '../ui';
import { PanelBody, PanelFooter } from './panel';
import { DismissButton, FailedWork, Paid } from './parts';
import { SourceFields } from './SourceFields';
import type { Proposal } from './useMaterial';
import { useWorkspace } from './useWorkspace';

/** What the thumbnails are made from: the video, the image, the story, the style. */
export function VideoTab() {
  const { brief, draft, references, styles, applyStyle, run, openStyles } = useWorkspace();
  const tools = {
    references,
    ...styles,
    onProfile: (profile: Parameters<typeof applyStyle>[0]) => void run(() => applyStyle(profile)),
    profileAside: <Button size="sm" variant="ghost" className="-my-1.5 -mr-2 h-7 px-2" onClick={() => openStyles()}>{text.video.manageStyles}</Button>,
  };
  return (
    <>
      <PanelBody>
        <div className="relative space-y-4">
          <DropZones onDrop={references.add} disabled={Boolean(references.uploading)} />
          <Field label={text.video.title} aside={<SuggestTitles />}>
            <Textarea data-fill="title" rows={1} maxLength={500} maxHeight={120} placeholder={briefText.projectTitlePlaceholder} value={draft.videoTitle} onChange={(event) => brief.patch({ videoTitle: event.target.value })} />
          </Field>
          <SuggestedTitles />
          <ReferenceTiles references={references} />
          <div className="flex items-center justify-between gap-2">
            <AddMenu references={references} />
            <Segmented
              label={briefText.format}
              size="sm"
              value={draft.outputFormat}
              onChange={(outputFormat) => brief.patch({ outputFormat })}
              options={[
                { value: 'landscape', label: briefText.formats.landscape, icon: <RectangleHorizontal /> },
                { value: 'portrait', label: briefText.formats.portrait, icon: <RectangleVertical /> },
              ]}
            />
          </div>
          {references.error && <p role="alert" className="text-ui-sm text-st-danger-fg"><StudioErrorText error={references.error} /></p>}
          {references.previewFailed && <p role="status" className="text-ui-sm text-st-fg-2">{briefText.previewFailed}</p>}
        </div>
        <Suggestions />
        <FailedWork actions={['prepare_brief', 'suggest_titles']} />
        <div className="border-t border-st-line">
          <Disclosure summary={briefText.image} defaultOpen><ImageFields narrow brief={brief} /></Disclosure>
          <Disclosure summary={briefText.story}><StoryFields narrow brief={brief} /></Disclosure>
          <Disclosure summary={briefText.style} value={brief.styleName}><StyleTray narrow brief={brief} tools={tools} /></Disclosure>
          <SourceFields />
        </div>
      </PanelBody>
      <PanelFooter><Create /></PanelFooter>
    </>
  );
}

/** Free: titles written from the thumbnail and the details. */
function SuggestTitles() {
  const { work, current, start, blocked } = useWorkspace();
  const key = `suggest_titles:${current?.id || ''}`;
  const running = work.operation.working === key || isRunning(work.operation.operations, 'suggest_titles');
  return (
    <Button
      size="sm"
      variant="ghost"
      className="-my-1.5 -mr-2 h-7 px-2"
      loading={running}
      disabled={blocked || Boolean(start.message)}
      onClick={() => void work.assist(key, 'suggest_titles', current ? { sourceVersionId: current.id } : {})}
    >
      {running ? text.video.suggesting : text.video.suggestTitles}
    </Button>
  );
}

const isRunning = (operations: ReturnType<typeof useWorkspace>['work']['operation']['operations'], action: StudioAction) =>
  operations.some((operation) => !isStudioTerminal(operation.state) && operation.items.some((item) => item.action === action));

/** The titles to choose from, or why there are none. */
function SuggestedTitles() {
  const { work, current, brief, draft } = useWorkspace();
  const problem = work.operation.actions[`suggest_titles:${current?.id || ''}`]?.problem;
  if (problem) return <p role="alert" className="text-ui-sm text-st-danger-fg"><StudioErrorText error={problem} /></p>;
  const suggested = work.operation.operations.flatMap((operation) => operation.items.flatMap(({ artifact }) => (artifact?.kind === 'title_suggestions' ? [{ id: operation.id, titles: artifact.titles }] : [])))[0];
  if (!suggested) return null;
  return (
    <section aria-label={text.video.suggested} className="relative rounded-xl bg-st-fill p-1">
      <div className="flex items-center justify-between pl-2.5">
        <h2 className="text-ui-sm font-medium text-st-fg-2">{text.video.suggested}</h2>
        <DismissButton onClick={() => work.operation.forget(suggested.id)} />
      </div>
      <ul>
        {suggested.titles.map(({ title, explanation }) => (
          <li key={title}>
            <button
              type="button"
              aria-pressed={draft.videoTitle === title}
              title={explanation}
              onClick={() => brief.patch({ videoTitle: title })}
              className="w-full rounded-lg px-2.5 py-2 text-left text-ui-sm text-st-fg transition-colors duration-150 hover:bg-st-fill-hover aria-pressed:bg-st-fill-active"
            >
              {title}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const isProposal = (artifact: { kind: string } | null): artifact is Proposal => artifact?.kind === 'youtube_source' || artifact?.kind === 'brief_proposal';

/** Details written from a video, a script or an image, waiting to be read before they are used. */
function Suggestions() {
  const { work, material } = useWorkspace();
  const { operations } = work.operation;
  if (isRunning(operations, 'prepare_brief')) return <p role="status"><Working className="text-ui-sm">{text.running.prepare_brief}</Working></p>;
  const ready = operations.flatMap((operation) => operation.items.flatMap(({ artifact }) => (isProposal(artifact) ? [{ operation, artifact }] : [])))
    .find(({ artifact }) => artifact.kind === 'brief_proposal');
  if (!ready) return null;
  return (
    <Notice
      title={text.suggestion.ready.prepare_brief}
      action={<>
        <Button size="sm" onClick={() => material.review(ready.artifact, ready.operation.id)}>{text.suggestion.review}</Button>
        <DismissButton onClick={() => work.operation.forget(ready.operation.id)} />
      </>}
    />
  );
}

function Create() {
  const { work, count, setCount, brief, draft, creation, project, start, available, blocked, choosing } = useWorkspace();
  const { create } = work;
  const untitled = !draft.videoTitle.trim();
  // A web address is not a subject: thumbnails made from it would be wasted credits.
  const link = Boolean(youtubeLink(draft.videoTitle)?.alone);
  const broken = brokenYoutubeLink(draft.videoTitle);
  const unavailable = untitled || link || broken || brief.wordsMissing;
  const short = create.credits !== null && available !== undefined && available < create.credits;
  return (
    <>
      {link && <p role="status" className="text-ui-sm text-st-warning-fg">{text.video.linkAsTitle}</p>}
      {broken && <p role="status" className="text-ui-sm text-st-warning-fg">{briefText.linkIncomplete}</p>}
      {brief.wordsMissing && !untitled && !link && !broken && <p role="status" className="text-ui-sm text-st-warning-fg">{briefText.wordsMissing}</p>}
      <Paid
        action={create.key}
        className="flex flex-wrap gap-y-2 [&>div:first-child]:w-full"
        buttonClassName="flex-1 rounded-r-none"
        label={createText.create(count)}
        credits={create.credits}
        // With thumbnails to choose from, the main button is the one that keeps or downloads.
        secondary={choosing}
        disabled={unavailable}
        running={creation ? text.creating(creation.items.length) : null}
        onRun={() => void create.run()}
        after={
          <CreateOptions
            count={count}
            onCount={setCount}
            mode={draft.conceptMode}
            onMode={(conceptMode) => brief.patch({ conceptMode })}
            disabled={work.operation.busy || Boolean(creation)}
            secondary={choosing}
            muted={unavailable || short || blocked || Boolean(start.message) || Boolean(project.saveError)}
          />
        }
      />
    </>
  );
}
