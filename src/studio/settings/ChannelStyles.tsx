import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { studioError } from '../../api/thumbnailStudio';
import { useMySubscription, useSubscriptionPlans } from '../../hooks/useSubscription';
import type { StudioProfile, StudioProfileRef, StudioProfileSettings } from '../../types/thumbnailStudio';
import { channelStyles as text } from '../copy/settings';
import { Button, LoadError, Notice, toast } from '../ui';
import { StyleLimitNotice, styleLimitProblem, styleLimitReached } from './planLimit';
import { StyleCards, StyleCardsLoading } from './StyleCards';
import { StyleEditor } from './StyleEditor';
import { StyleRows, StyleRowsLoading } from './StyleRows';
import { StylesEmpty } from './StylesEmpty';
import { useManagedStyles } from './useManagedStyles';

/** The id of a channel style, or `new`. */
export type OpenStyle = string | null;

export interface ChannelStylesProps {
  /** Beside a project: uses a channel style there, or none. Without it the styles are only managed. */
  onApply?: (style: StudioProfileRef | null) => Promise<void>;
  /** The one the project uses, to mark it. */
  appliedId?: string | null;
  /** The free suggestion of a style from its look (projects). */
  describeAction?: (assetId: string) => React.ReactNode;
  /** Settings accepted elsewhere: a new channel style opens with them. */
  acceptedStyle?: Partial<StudioProfileSettings> | null;
  onCloseEditor?: () => void;
  /** The open one. With `onOpenChange` the caller holds it, for example in the address. */
  open?: OpenStyle;
  onOpenChange?: (open: OpenStyle) => void;
  /** Shown under the list, not while one is open. */
  children?: React.ReactNode;
}

/** The channel styles of an account: the list, or the one being changed in its place. */
export function ChannelStyles({ onApply, appliedId, describeAction, acceptedStyle, onCloseEditor, open: held, onOpenChange, children }: ChannelStylesProps) {
  const { query, styles, refresh, hasMore, loadMore, loadingMore, moreError } = useManagedStyles();
  const [own, setOwn] = useState<OpenStyle>(held ?? null);
  const open = onOpenChange ? held ?? null : own;
  const setOpen = onOpenChange ?? setOwn;
  useEffect(() => { if (held) setOwn(held); }, [held]);
  const offered = useRef<ChannelStylesProps['acceptedStyle']>(null);
  useEffect(() => {
    if (!acceptedStyle || offered.current === acceptedStyle) return;
    offered.current = acceptedStyle;
    if (!open) setOpen('new');
  }, [acceptedStyle, open, setOpen]);

  // The plan's limit is said before a form is filled. Once a form is open it stays: saving says it.
  const plan = useMySubscription();
  const plans = useSubscriptionPlans();
  const limit = styleLimitReached(plan.data, plans.data);
  const style = styles.find((item) => item.id === open) ?? null;
  // What the form was opened with. It outlives the list: a style removed elsewhere keeps what is typed here.
  const session = useRef<{ id: string; style: StudioProfile | null } | null>(null);
  if (session.current?.id !== open) {
    session.current = null;
    // A new one needs no list: it opens even when the list did not load.
    if (open === 'new' && !query.isPending && !limit) session.current = { id: open, style: null };
    else if (open && style && !style.readOnly) session.current = { id: open, style };
  }
  const editing = session.current;
  const refused = open === 'new' && !editing && !query.isPending ? limit : null;

  // Focus comes back to what opened the form, also when the browser's Back closed it.
  const box = useRef<HTMLDivElement>(null);
  const returnTo = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (editing) { returnTo.current ??= editing.id; return; }
    if (!returnTo.current || !box.current) return;
    const target = box.current.querySelector<HTMLElement>(`[data-style-id="${returnTo.current}"]`) ?? box.current.querySelector<HTMLElement>('[data-style-id="new"]');
    returnTo.current = null;
    target?.focus();
  });
  const close = (saved?: StudioProfile) => { if (saved) returnTo.current = saved.id; setOpen(null); onCloseEditor?.(); };

  const [saving, setSaving] = useState<string | null | undefined>();
  const [error, setError] = useState('');
  const use = async (chosen: StudioProfile | null) => {
    if (!onApply) return;
    setSaving(chosen?.id ?? null);
    setError('');
    try {
      await onApply(chosen && { id: chosen.id, version: chosen.version });
      toast.success(chosen ? text.used(chosen.name) : text.noneUsed);
    } catch (failure) {
      const stale = studioError(failure).code === 'PROFILE_CHANGED';
      setError(stale ? text.changed : studioError(failure).message);
      if (stale || styleLimitProblem(failure)) await refresh();
    } finally {
      setSaving(undefined);
    }
  };

  if (editing) {
    return (
      <StyleEditor
        key={editing.id}
        style={editing.style}
        accepted={acceptedStyle}
        describeAction={describeAction}
        narrow={Boolean(onApply)}
        refresh={refresh}
        onClose={close}
      />
    );
  }
  if (query.isPending) return onApply ? <StyleRowsLoading /> : <StyleCardsLoading />;
  if (query.isError && !query.data) return <LoadError onRetry={() => { void query.refetch(); }} retrying={query.isFetching}>{text.failed}</LoadError>;

  const actions = { styles, onOpen: (item: StudioProfile) => setOpen(item.id), onCreate: () => setOpen('new') };
  const editable = styles.some((item) => !item.readOnly);
  return (
    <div ref={box} className="space-y-5">
      {styles.some((item) => item.readOnly) && <StyleLimitNotice problem={{ kind: 'readOnly' }} />}
      {onApply
        ? <StyleRows {...actions} usedId={appliedId} saving={saving} disabled={saving !== undefined} onUse={(item) => { void use(item); }} />
        : styles.length ? <StyleCards {...actions} refusal={refused} /> : <StylesEmpty onCreate={actions.onCreate} />}
      {refused && (onApply || !styles.length) && <StyleLimitNotice problem={{ kind: 'limit', details: refused }} />}
      {refused && acceptedStyle?.styleAssetId && editable && <p className="text-ui-sm text-st-fg-2">{text.updateWithLook}</p>}
      {error && <Notice tone="danger">{error}</Notice>}
      {hasMore && <Button size="sm" loading={loadingMore} onClick={() => { void loadMore(); }}>{text.loadMore}</Button>}
      {moreError && <Notice tone="danger">{moreError}</Notice>}
      {children}
    </div>
  );
}
