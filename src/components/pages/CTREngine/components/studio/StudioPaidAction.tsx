import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BuyCreditsModal } from "../BuyCreditsModal";
import { common } from "../../../../../studio/copy/common";
import { paid } from "../../../../../studio/copy/paid";
import { busyProps, Button, buttonClass, cn, Notice, Price, Spinner } from "../../../../../studio/ui";
import { StudioErrorDetail } from "./StudioErrorDetail";
import type { StudioActionState } from "../../../../../hooks/useStudioOperation";
import {
  clearPendingPaidAction,
  PENDING_ACTION_EVENT,
  readPendingPaidAction,
  type PendingPaidAction,
} from "../../../../../utils/studioDraft";

/**
 * A priced button inside a credits scope reports whether the credits stop it;
 * the scope then shows one notice for the whole tool area. `short`: the balance
 * does not cover the price; `refused`: the server said so (402) while the
 * balance read looked enough.
 */
type Shortfall = "short" | "refused" | null;
type ShortfallReport = (id: string, shortfall: Shortfall, action?: PendingPaidAction) => void;
const ShortfallContext = createContext<ShortfallReport | null>(null);

/** "Not enough credits", with the button that opens the credit packs. */
function CreditsNotice({ onBuy, className }: { onBuy: () => void; className?: string }) {
  return (
    <Notice role="alert" className={className} title={paid.notEnough} action={<Button size="sm" onClick={onBuy}>{paid.getCredits}</Button>} />
  );
}

/**
 * One tool area (a Studio step, the create bar, a batch). Its priced buttons
 * stay disabled with their price when the balance does not cover them, and the
 * area shows a single "Not enough credits" notice
 * instead of one under every button.
 */
export function StudioCreditsScope({ availableCredits, children, noticeClassName }: {
  availableCredits?: number;
  children: React.ReactNode;
  noticeClassName?: string;
}) {
  const [shortfalls, setShortfalls] = useState<
    Readonly<Record<string, { shortfall: Exclude<Shortfall, null>; action?: PendingPaidAction }>>
  >({});
  const [buying, setBuying] = useState(false);
  const report = useCallback<ShortfallReport>((id, value, action) => {
    setShortfalls((previous) => {
      const old = previous[id];
      if ((old?.shortfall ?? null) === value && old?.action?.id === action?.id && old?.action?.credits === action?.credits && old?.action?.label === action?.label)
        return previous;
      const next = { ...previous };
      if (value) next[id] = { shortfall: value, action };
      else delete next[id];
      return next;
    });
  }, []);
  const entries = Object.values(shortfalls);
  const reasons = entries.map((entry) => entry.shortfall);
  // The action to offer again after paying: the one the server refused (it was
  // clicked), else the first one the balance does not cover.
  const pendingAction =
    (entries.find((entry) => entry.shortfall === "refused") ?? entries[0])?.action ?? null;
  return (
    <ShortfallContext.Provider value={report}>
      {reasons.length > 0 && (
        <CreditsNotice
          onBuy={() => setBuying(true)}
          className={noticeClassName}
        />
      )}
      {children}
      {createPortal(
        <BuyCreditsModal isOpen={buying} onClose={() => setBuying(false)} pendingAction={pendingAction} availableCredits={availableCredits} />,
        document.body,
      )}
    </ShortfallContext.Provider>
  );
}

/**
 * The priced action this screen was waiting on when the creator left to get
 * credits (studioDraft `rememberPendingPaidAction`), if it is this one. Read on
 * load (back from Stripe) and when an upgrade in place writes it.
 */
function usePendingPaidAction(actionId: string) {
  const [pending, setPending] = useState(() => readPendingPaidAction(window.location.pathname));
  useEffect(() => {
    const reread = () => setPending(readPendingPaidAction(window.location.pathname));
    window.addEventListener(PENDING_ACTION_EVENT, reread);
    return () => window.removeEventListener(PENDING_ACTION_EVENT, reread);
  }, []);
  const consume = useCallback(() => {
    clearPendingPaidAction();
    setPending(null);
  }, []);
  return { pending: pending && pending.id === actionId ? pending : null, consume };
}

/** The button alone, or in one piece with its options. */
const ButtonGroup = ({ after, children }: { after?: React.ReactNode; children: React.ReactNode }) =>
  after ? <div className="flex min-w-0 max-sm:w-full">{children}{after}</div> : <>{children}</>;

/**
 * One click on a button that shows its price ("Create 2 thumbnails", 30
 * credits): the click quotes and starts the work. The
 * current shared balance decides before the click; a shortfall is told once by
 * the surrounding StudioCreditsScope (or here, outside any scope). A refusal,
 * or the rare changed price with its single confirmation, shows right below.
 */
export function StudioPaidAction({
  label,
  credits,
  onRun,
  disabled = false,
  working = false,
  workingLabel = paid.starting,
  running = null,
  availableCredits,
  unavailable = null,
  state,
  onConfirm,
  confirmLabel,
  secondary = false,
  type = "button",
  buttonClassName,
  className = "space-y-2",
  icon,
  after,
  children,
  actionKey,
  sayFree,
}: {
  label: string;
  /** The price on the button; 0 (free, unless `sayFree`) and null (unknown) show none. */
  credits: number | null;
  onRun: () => void;
  /** Nothing to send yet, or the page is busy. */
  disabled?: boolean;
  /** This click is being handled. */
  working?: boolean;
  workingLabel?: string;
  /**
   * The work this button started is still running ("Generating 2 concepts…"):
   * the button shows it with a turning circle and cannot be clicked again.
   */
  running?: string | null;
  /** Current shared balance (useStudioBalance); undefined while unknown. */
  availableCredits?: number;
  /** Why new work cannot start right now (paused or unavailable). */
  unavailable?: string | null;
  /** This action's refusal or changed price (useStudioOperation `actions[key]`). */
  state?: StudioActionState;
  /** Starts the work at its changed price. */
  onConfirm?: () => void;
  /** The verb on the changed-price button, for example "Generate". */
  confirmLabel?: string;
  secondary?: boolean;
  type?: "button" | "submit";
  buttonClassName?: string;
  /** The wrapper; `contents` lets the button and notices join a parent flex row. */
  className?: string;
  icon?: React.ReactNode;
  /** Joined to the button's right side: its options. */
  after?: React.ReactNode;
  /** What the work changes and keeps, shown above the button. */
  children?: React.ReactNode;
  /**
   * The action's key on its page (useStudioOperation `actions[key]`): after
   * the creator gets credits for it, this button is offered again.
   * Defaults to the label.
   */
  actionKey?: string;
  /** This button costs credits at other times: it says when it is free. */
  sayFree?: boolean;
}) {
  const [buyingCredits, setBuyingCredits] = useState(false);
  const scope = useContext(ShortfallContext);
  const id = useId();
  const short =
    credits !== null &&
    credits > 0 &&
    availableCredits !== undefined &&
    availableCredits < credits;
  const problem = state?.problem;
  const priceChange = state?.priceChange;
  const resumeId = actionKey ?? label;
  const { pending, consume } = usePendingPaidAction(resumeId);
  // Back with more credits than when the creator left: this action is offered
  // again as its one priced button. It never starts without the click.
  const arrived =
    pending !== null &&
    !short &&
    availableCredits !== undefined &&
    (pending.availableBefore === null || availableCredits > pending.availableBefore);
  // The balance, or the server (402), says the credits do not cover it.
  const shortfall: Shortfall = short ? "short" : problem?.kind === "credits" && !arrived ? "refused" : null;
  useEffect(() => {
    scope?.(id, shortfall, { id: resumeId, label, credits });
  }, [scope, id, shortfall, resumeId, label, credits]);
  const button = useRef<HTMLButtonElement>(null);
  const shown = useRef(false);
  useEffect(() => {
    if (!arrived || shown.current) return;
    shown.current = true;
    button.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [arrived]);
  const busy = working || Boolean(running);
  const click = () => {
    if (pending) consume();
    if (type !== "submit") onRun();
  };
  useEffect(() => () => {
    scope?.(id, null);
  }, [scope, id]);
  return (
    <div className={className}>
      {children}
      {arrived && <p role="status" className="basis-full text-ui-sm text-st-success-fg">{paid.arrived}</p>}
      <ButtonGroup after={after}>
      <button
        ref={button}
        type={type}
        className={cn(buttonClass({ variant: secondary ? "secondary" : "primary" }), buttonClassName, arrived && "outline outline-2 outline-offset-2 outline-st-success")}
        disabled={!busy && (disabled || short || Boolean(unavailable))}
        {...busyProps(busy, click)}
      >
        {busy ? <Spinner /> : icon}
        {working ? workingLabel : running || label}
        {!busy && <Price credits={credits} sayFree={sayFree} />}
      </button>
      </ButtonGroup>
      {shortfall && !scope && (
        <>
          <CreditsNotice onBuy={() => setBuyingCredits(true)} className="basis-full" />
          {/* Outside any form or fieldset around the button (the create form, the editor). */}
          {createPortal(
            <BuyCreditsModal
              isOpen={buyingCredits}
              onClose={() => setBuyingCredits(false)}
              pendingAction={{ id: resumeId, label, credits }}
              availableCredits={availableCredits}
            />,
            document.body,
          )}
        </>
      )}
      {unavailable && (
        <p role="status" className="basis-full text-ui-sm text-st-warning-fg">
          {unavailable}
        </p>
      )}
      {problem && problem.kind !== "credits" && !(unavailable && problem.kind === "unavailable") && (
        <p role="alert" className="basis-full text-ui-sm text-st-danger-fg">
          {problem.message}
          <StudioErrorDetail error={problem} />
        </p>
      )}
      {priceChange && onConfirm && !working && (
        <div role="status" className="flex basis-full flex-wrap items-center gap-x-3 gap-y-2 text-ui-sm text-st-fg">
          {credits === null ? paid.priceIs(common.credits(priceChange.credits)) : paid.priceChanged(common.credits(priceChange.credits))}
          <Button
            size="sm"
            disabled={disabled || Boolean(unavailable) || (availableCredits !== undefined && availableCredits < priceChange.credits)}
            onClick={onConfirm}
          >
            {confirmLabel || label}
          </Button>
        </div>
      )}
    </div>
  );
}
