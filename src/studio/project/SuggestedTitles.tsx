import React from 'react';
import { StudioErrorText } from '../../components/pages/CTREngine/components/studio/StudioErrorDetail';
import { common } from '../copy/common';
import { project as text } from '../copy/project';
import { Button, Notice } from '../ui';
import { DismissButton, FailedWork, runningWork, useElapsed } from './parts';
import { useWorkspace } from './useWorkspace';

/** The server stops writing titles before this: past it, its answer is not coming. */
const WAIT_SECONDS = 120;

/** Free: titles written from the thumbnail and the details. */
function useTitles() {
  const { work, current, start, blocked } = useWorkspace();
  const { operations, working, actions } = work.operation;
  const key = `suggest_titles:${current?.id || ''}`;
  const writing = runningWork(operations, 'suggest_titles');
  const waited = useElapsed(writing?.startedAt);
  const late = Boolean(writing) && waited !== null && waited > WAIT_SECONDS;
  return {
    operations,
    late,
    running: working === key || (Boolean(writing) && !late),
    problem: actions[key]?.problem,
    disabled: blocked || Boolean(start.message),
    ask: () => void work.assist(key, 'suggest_titles', current ? { sourceVersionId: current.id } : {}),
    forget: work.operation.forget,
  };
}

export function SuggestTitles() {
  const { running, disabled, ask } = useTitles();
  return (
    <Button size="sm" variant="ghost" className="-my-1.5 -mr-2 h-7 px-2" loading={running} disabled={disabled} onClick={ask}>
      {running ? text.video.suggesting : text.video.suggestTitles}
    </Button>
  );
}

/** The titles to choose from, the last ones written until they are put away, or why there are none. */
export function SuggestedTitles() {
  const { brief, draft } = useWorkspace();
  const { operations, late, running, problem, disabled, ask, forget } = useTitles();
  const answers = operations.flatMap(({ id, state, items }) => items
    .filter((item) => item.action === 'suggest_titles' && state === 'succeeded')
    .map(({ artifact }) => ({ id, titles: artifact?.kind === 'title_suggestions' ? artifact.titles : [] })));
  const suggested = answers.find(({ titles }) => titles.length);
  const empty = answers.find(({ titles }) => !titles.length);
  const again = <Button size="sm" loading={running} disabled={disabled} onClick={ask}>{common.retry}</Button>;
  return (
    <>
      {problem && <p role="alert" className="text-ui-sm text-st-danger-fg"><StudioErrorText error={problem} /></p>}
      {late && !running && <Notice tone="danger" title={text.failed.suggest_titles} action={again}>{text.video.titlesLate}</Notice>}
      {empty && !running && !late && (
        <Notice tone="danger" title={text.failed.suggest_titles} action={<>{again}<DismissButton onClick={() => forget(empty.id)} /></>}>{text.video.titlesEmpty}</Notice>
      )}
      <FailedWork actions={['suggest_titles']} />
      {suggested && (
        <section aria-label={text.video.suggested} className="relative rounded-xl bg-st-fill p-1">
          <div className="flex items-center justify-between pl-2.5">
            <h2 className="text-ui-sm font-medium text-st-fg-2">{text.video.suggested}</h2>
            <DismissButton onClick={() => forget(suggested.id)} />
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
      )}
    </>
  );
}
