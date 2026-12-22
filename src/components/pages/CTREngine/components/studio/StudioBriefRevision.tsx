import React, { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { thumbnailStudioApi } from "../../../../../api/thumbnailStudio";
import { useStudioAssets } from "../../../../../hooks/useStudioAssets";
import { studioOperationKey } from "../../../../../hooks/useStudioOperation";
import type { StudioBriefInputV1, StudioOperation, StudioOperationItem, StudioRevision } from "../../../../../types/thumbnailStudio";
import { thumbnailMediaUrl } from "../../../../../utils/thumbnailMediaUrl";
import { studioButton, studioField, studioSecondary } from "./StudioControls";

export function canRevise(item: StudioOperationItem) {
  return item.action === "generate" && item.state === "failed" &&
    (item.errorCode === "GENERATION_DECLINED" || item.errorCode === "PROVIDER_REJECTED");
}

/** A different browser has neither the original operation ID in storage nor a running job to poll. */
export function useRevisionOffer(account: string, projectId: string, savedId: string | undefined, live: StudioOperation[]) {
  const hasSaved = live.some(op => op.id === savedId);
  const history = useQuery({
    queryKey: studioOperationKey(savedId || "", account),
    queryFn: () => thumbnailStudioApi.operation(savedId!),
    enabled: Boolean(savedId && !hasSaved),
    retry: false,
    staleTime: 60_000,
  });
  const all = !hasSaved && history.data ? [...live, history.data] : live;
  const last = all.filter(op => op.startedAt && op.items.some(item =>
    item.projectId === projectId && item.action === "generate",
  )).sort((a, b) => Date.parse(b.startedAt!) - Date.parse(a.startedAt!))[0];
  const issues = last?.items.filter(item => item.projectId === projectId && canRevise(item)) || [];
  return issues.find(item => item.errorCode === "GENERATION_DECLINED") || issues[0];
}

const compositions = {
  reactions: ["Two reactions", "Draw two original, fictional characters reacting to the same event. Put a surprised expression on one side and a deadpan response on the other. Use one simple prop between them to explain the joke."],
  contrast: ["Side by side", "Show two contrasting examples from the video side by side, drawn from the same angle. Use a single strong color change to highlight what differs."],
  focus: ["One focal point", "Show the subject in the foreground with one detail from the setting behind it. Use a tight crop, natural light and a simple background."],
};

type Composition = keyof typeof compositions;

function initialComposition(draft: StudioBriefInputV1): Composition {
  const title = draft.videoTitle.trim().replace(/\s+/g, " ");
  const context = [title, draft.creatorHook, draft.summary].join(" ");
  return /\b(reactions?|pranks?|comedy|funny|humou?r|laughs?|jokes?|duo|two friends|both|réactions?|humour|blague)\b/i.test(context)
    ? "reactions" : /\b(vs|versus|compare|comparison|before and after)\b/i.test(context)
      ? "contrast" : "focus";
}

function suggestion(draft: StudioBriefInputV1, idea: Composition) {
  const title = draft.videoTitle.trim().replace(/\s+/g, " ");
  return `For “${title}”, create an original illustration. ${compositions[idea][1]} Leave clear space ${draft.outputFormat === "portrait" ? "at the top" : "on the left"}.`;
}

type Props = {
  draft: StudioBriefInputV1;
  revision: StudioRevision;
  busy: boolean;
  onApply: (value: StudioBriefInputV1) => void;
  onCancel: () => void;
};

/** Local preview only. Never change the current brief or request work while reviewing. */
export function StudioBriefRevision({ draft, revision, busy, onApply, onCancel }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: "start" });
  }, []);
  const [composition, setComposition] = useState(() => initialComposition(draft));
  const [edits, setEdits] = useState<Partial<Record<Composition, string>>>({});
  const direction = edits[composition] ?? suggestion(draft, composition);
  const [choice, setChoice] = useState<"remove" | "keep" | null>(null);
  const inherited = revision.profileSnapshot?.settings;
  const roles = (["faceAssetId", "logoAssetId", "styleAssetId"] as const)
    .map(key => draft.overrides[key] === undefined ? inherited?.[key] : draft.overrides[key]);
  const ids = Array.from(new Set([...draft.subjectAssetIds, ...roles].filter((id): id is string => !!id)));
  const { queries } = useStudioAssets(ids);
  const remove = choice === "remove";
  const changed = direction.trim() !== draft.visualDirection.trim() || remove;
  const ready = changed && direction.trim() && (!ids.length || choice);
  return (
    <section aria-label="Revise your brief" className="space-y-4 rounded-2xl border border-orange-400/30 bg-[#141416] p-5 text-sm text-zinc-300">
      <h2 tabIndex={-1} ref={heading} className="text-xl font-semibold text-white">Plan a different composition</h2>
      <p>Review the subject, title and references. Use content you have permission to use. The same safety checks apply to every new request.</p>
      <p className="break-words font-medium text-white">{draft.videoTitle}</p>
      {draft.visualDirection && <details><summary>Current direction</summary><p className="mt-2 whitespace-pre-wrap break-words">{draft.visualDirection}</p></details>}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a composition">
        {(Object.keys(compositions) as Composition[]).map(key =>
          <button type="button" key={key} aria-pressed={composition === key}
            className={composition === key ? "rounded-xl border border-orange-400 bg-orange-400/10 px-3 py-2 text-sm text-orange-200" : studioSecondary}
            onClick={() => setComposition(key)}>{compositions[key][0]}</button>)}
      </div>
      <label className="block">Suggested visual direction
        <textarea rows={7} className={studioField + " mt-2"} maxLength={3000} value={direction} onChange={event => setEdits({ ...edits, [composition]: event.target.value })} />
      </label>
      {ids.length > 0 && <fieldset className="space-y-3">
        <legend className="font-medium text-white">Review your references</legend>
        <div className="flex flex-wrap gap-2">
          {queries.map(({ data }, index) => data?.url ?
            <img key={ids[index]} src={thumbnailMediaUrl(data.url)} alt={`Reference ${index + 1}`} className="h-20 w-32 rounded-lg bg-black object-contain" /> :
            <span key={ids[index]}>Reference {index + 1} · No preview</span>)}
        </div>
        <label className="block"><input type="radio" name="reference-choice" checked={remove} onChange={() => setChoice("remove")} /> Remove references from this brief only</label>
        <label className="block"><input type="radio" name="reference-choice" checked={choice === "keep"} onChange={() => setChoice("keep")} /> I reviewed the images and want to keep them</label>
        <p>Your uploaded files and channel profile stay unchanged.</p>
      </fieldset>}
      <p>Revise for free. You’ll see the price before you generate.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={studioButton + " !text-black"} disabled={!ready || busy} onClick={() => onApply({
          ...draft, visualDirection: direction.trim(),
          ...(remove ? { subjectAssetIds: [], overrides: { ...draft.overrides, faceAssetId: null, logoAssetId: null, styleAssetId: null } } : {}),
        })}>Apply to my brief</button>
        <button type="button" className={studioSecondary} onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}
