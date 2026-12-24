import React, { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { StudioCreditsScope } from '../../components/pages/CTREngine/components/studio/StudioPaidAction';
import type { StudioEntryState } from '../../utils/studioEntry';
import { common } from '../copy/common';
import { create as createText } from '../copy/create';
import { ideas as text } from '../copy/ideas';
import { Tip } from '../tips/Tip';
import { Button, Checkbox, cn, EmptyState, Notice, Skeleton, Textarea, Working } from '../ui';
import { FailedWork, Paid, runningWork, useElapsed } from './parts';
import { MAX_CREATED, type IdeaCard } from './useIdeas';
import { useWorkspace } from './useWorkspace';

/** The server stops looking for ideas before this: past it, its answer is not coming. */
const WAIT_SECONDS = 150;
const GRID = 'grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,20rem),1fr))]';

/** One job: choose. The ideas do not look alike, each can be rewritten, and only the chosen ones are created. */
export function IdeasView() {
  const { ideas, work, start, available, creation, beside, go } = useWorkspace();
  const { cards, chosen, outdated, askKey, ask, picked } = ideas;
  const { operations, working } = work.operation;
  const writing = runningWork(operations, 'suggest_ideas');
  const waited = useElapsed(writing?.startedAt);
  const late = Boolean(writing) && waited !== null && waited > WAIT_SECONDS;
  const busy = working === askKey || (Boolean(writing) && !late);
  // Ideas stay in the browser that asked for them: on another one there are none to choose from.
  const none = !cards.length && !busy;
  useArrival(() => void ask());

  return (
    <StudioCreditsScope availableCredits={available} noticeClassName="shrink-0">
      <div className="flex min-h-9 shrink-0 items-center justify-between gap-2 px-1">
        {!none && <h2 className="min-w-0 text-title font-semibold text-st-fg">{text.choose}</h2>}
        {!beside && <Button size="sm" className="ml-auto" onClick={() => go({ tab: 'video' })}>{text.changeDetails}</Button>}
      </div>
      <div className="min-h-0 flex-1 space-y-3 lg:overflow-y-auto lg:p-1" aria-busy={busy}>
        <Kept />
        {outdated && !busy && <Notice title={text.changed} action={<Button size="sm" disabled={Boolean(start.message)} onClick={() => void ask()}>{text.fresh}</Button>} />}
        {late && <Notice tone="danger" title={text.failed} action={<Button size="sm" onClick={() => void ask()}>{common.retry}</Button>}>{text.late}</Notice>}
        <FailedWork actions={['suggest_ideas']} />
        {none && !late && <EmptyState title={text.none} action={<Paid secondary sayFree action={askKey} label={text.see} credits={0} onRun={() => void ask()} />} />}
        <ul aria-label={text.view} className={GRID}>
          {cards.map((card) => <Idea key={card.key} card={card} chosen={chosen.includes(card.key)} full={chosen.length >= MAX_CREATED} />)}
          {busy && Array.from({ length: 3 }, (_, index) => <li key={index}><Skeleton className="h-72 rounded-xl" /></li>)}
        </ul>
      </div>
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-2 bg-st-surface py-2 max-lg:sticky max-lg:bottom-0 max-lg:z-10">
        <div className="flex min-h-9 items-center">
          {busy
            ? <Working className="text-ui-sm">{text.writing}</Working>
            // For other details, the notice above has the button.
            : !none && !outdated && <Paid secondary sayFree action={askKey} label={text.more} credits={0} onRun={() => void ask()} />}
        </div>
        {cards.length > 0 && (
          <Tip id="pick" when={!busy && !creation && !start.message} side="top" untilUsed>
            <Paid
              action={ideas.create.key}
              label={createText.create(Math.max(1, picked.length))}
              credits={ideas.create.credits}
              disabled={!picked.length || ideas.incomplete || Boolean(creation)}
              onRun={() => void ideas.create.run()}
            />
          </Tip>
        )}
      </div>
    </StudioCreditsScope>
  );
}

/** Coming from "See ideas" on Create: that click asked for them, once. */
function useArrival(ask: () => void) {
  const { ideas } = useWorkspace();
  const location = useLocation();
  const [wanted] = useState(() => Boolean((location.state as { studioEntry?: StudioEntryState } | null)?.studioEntry?.ideas));
  const done = useRef(false);
  const latest = useRef(ask);
  latest.current = ask;
  const none = !ideas.cards.length;
  useEffect(() => {
    if (!wanted || done.current || !none) return;
    done.current = true;
    // The address is replaced without its state: a reload does not ask again.
    window.history.replaceState({ ...window.history.state, usr: null }, '');
    latest.current();
  }, [wanted, none]);
}

/** What no idea may change, when there is something. */
function Kept() {
  const { brief, draft, styles } = useWorkspace();
  const { text: words } = brief;
  const styled = styles.profiles.some((profile) => profile.id === draft.profile?.id);
  const parts = [
    draft.subjectAssetIds.length === 1 && text.parts.photo,
    draft.subjectAssetIds.length > 1 && text.parts.photos,
    words.mode === 'exact' && words.value.trim() && text.parts.words(words.value.trim()),
    styled ? text.parts.style : draft.overrides.styleAssetId && text.parts.look,
  ].filter((part): part is string => Boolean(part));
  return parts.length ? <p className="text-ui-sm text-st-fg-2">{text.keeps(parts)}</p> : null;
}

const editable = '-mx-2 w-[calc(100%+1rem)] rounded-md bg-st-fill px-2 py-1 transition-colors duration-150 hover:bg-st-fill-hover focus:bg-st-fill-active placeholder:text-st-fg-3';

function Idea({ card: { key, idea }, chosen, full }: { card: IdeaCard; chosen: boolean; full: boolean }) {
  const { ideas, title } = useWorkspace();
  const [rewriting, setRewriting] = useState(false);
  const id = useId();
  const locked = full && !chosen;
  const drawable = Boolean(idea.scene.trim());
  // Without a picture there is nothing to read: the field stays open.
  const open = rewriting || !drawable;
  return (
    <li
      title={locked ? text.full : undefined}
      className={cn('relative flex flex-col gap-3 rounded-xl bg-st-fill p-4 transition-colors duration-150', !open && !locked && 'hover:bg-st-fill-hover', chosen && 'ring-2 ring-inset ring-white')}
    >
      <div className="flex items-start justify-between gap-2">
        <Checkbox
          label={<span className="text-ui font-semibold text-st-fg">{text.angles[idea.angle] ?? text.other}</span>}
          checked={chosen}
          disabled={locked}
          onChange={() => ideas.toggle(key)}
          // The whole card answers the press.
          className={cn(!open && "static after:absolute after:inset-0 after:content-['']")}
        />
        <Button size="sm" variant="ghost" aria-expanded={open} disabled={!drawable} className="z-[1] -my-1.5 -mr-2" onClick={() => setRewriting(!rewriting)}>{open ? common.done : text.rewrite}</Button>
      </div>
      {open ? (
        <>
          <Row id={`${id}-scene`} label={text.scene}>
            <Textarea bare id={`${id}-scene`} rows={3} maxLength={900} value={idea.scene} onChange={(event) => ideas.change(key, { scene: event.target.value })} className={cn(editable, 'text-ui-sm leading-relaxed')} />
          </Row>
          <Row id={`${id}-words`} label={text.words}>
            <Textarea bare id={`${id}-words`} rows={1} maxLength={90} placeholder={text.noWords} value={idea.headline} onChange={(event) => ideas.change(key, { headline: event.target.value.replace(/\n/g, ' ') })} className={cn(editable, 'font-semibold')} />
          </Row>
          <Row id={`${id}-title`} label={text.title}>
            <Textarea bare id={`${id}-title`} rows={1} maxLength={100} placeholder={title} value={idea.title} onChange={(event) => ideas.change(key, { title: event.target.value.replace(/\n/g, ' ') })} className={cn(editable, 'text-ui-sm')} />
          </Row>
        </>
      ) : (
        <>
          <p className="text-ui-sm leading-relaxed text-st-fg-2">{idea.scene}</p>
          <dl className="mt-auto grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1 text-ui-sm">
            <dt className="text-st-fg-3">{text.words}</dt>
            <dd className={idea.headline.trim() ? 'font-semibold text-st-fg' : 'text-st-fg-3'}>{idea.headline.trim() || text.noWords}</dd>
            {idea.title.trim() && <><dt className="text-st-fg-3">{text.title}</dt><dd className="text-st-fg">{idea.title}</dd></>}
          </dl>
        </>
      )}
    </li>
  );
}

const Row = ({ id, label, children }: { id: string; label: string; children: React.ReactNode }) => (
  <div>
    <label htmlFor={id} className="text-ui-xs text-st-fg-3">{label}</label>
    {children}
  </div>
);
