import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ctrApi from '../../api/ctr';
import {
  auditSessionState, clearAuditSession, getAuditSession, restoreAuditSession, startAuditSession, stopWaitingForAuditSession, subscribeAuditSession,
  type AuditSession,
} from '../../hooks/channelAuditSession';
import useCTREngine from '../../hooks/useCTREngine';
import { useStudioAccountState } from '../../hooks/useStudioAccount';
import { isChannelAuditV2, type ChannelAuditResult } from '../../types/ctr';
import { plainApiError, type PlainApiError } from '../../utils/plainApiError';
import { channel as copy } from '../copy/channel';
import { isKept, KEPT, readAuditId, readLastChannel, rememberChannel, REPORT_PARAMS } from './address';
import { useReportFixture } from './useReportFixture';
import { useYouTubeReturn } from './useYouTubeReturn';

/** What failed, and what "Try again" repeats: an audit, or only the reading of a saved report. */
export type ChannelAuditFailure = PlainApiError & {
  retry: { kind: 'audit'; channel: string; goal?: string } | { kind: 'open'; id: number };
};

/** Sending the same request again can help (server trouble, a limit, no answer), unlike a wrong channel. */
export const canRetry = ({ code, status }: Pick<ChannelAuditFailure, 'code' | 'status'>) =>
  code !== 'AUDIT_DAILY_LIMIT' && (status === null || status === 408 || status === 429 || status >= 500);

/** `waiting`: the account is not known yet, so neither is an audit it has in progress. `unknown`: the wait is over without an answer. */
export type ChannelAuditPhase = 'waiting' | 'signIn' | 'report' | 'opening' | 'running' | 'unknown' | 'form';

const isUnresolved = (session: AuditSession | null) => Boolean(session && ['running', 'unknown'].includes(auditSessionState(session)));
const statusOf = (error: unknown): number | null => (error as { response?: { status?: number } } | undefined)?.response?.status ?? null;
const goalOf = (audit: ChannelAuditResult) => (isChannelAuditV2(audit) ? audit.publicResearch?.creatorGoal || '' : '');
/** Null for an old report, or one that could not be saved. */
export const reportId = (audit: ChannelAuditResult) => (isChannelAuditV2(audit) && typeof audit.id === 'number' ? audit.id : null);

/**
 * One channel audit, from the link to the report. The request belongs to
 * `channelAuditSession`, not to this page: leaving never cancels it, coming back finds it,
 * and nothing here ever sends it a second time without a click.
 */
export function useChannelAudit() {
  const { refreshQuota, isAnonymous } = useCTREngine();
  const { account, resolved } = useStudioAccountState();
  const signedIn = resolved && account !== 'anonymous';
  const location = useLocation();
  const navigate = useNavigate();
  const linkedId = readAuditId(location.search);

  const { answer: youtube, dismiss: dismissYouTube } = useYouTubeReturn();
  const [draft, setDraft] = useState(() => ({ channel: youtube ? readLastChannel(account) : '', goal: '' }));
  /** `channelRef` is the channel of the report on screen, never what is typed in the form. */
  const [report, setReport] = useState<{ audit: ChannelAuditResult; channelRef: string } | null>(null);
  const [opening, setOpening] = useState<number | null>(linkedId);
  const [auditing, setAuditing] = useState(false);
  const [unknown, setUnknown] = useState(false);
  const [failure, setFailure] = useState<ChannelAuditFailure | null>(null);
  const [signInRequired, setSignInRequired] = useState(false);

  /** Every intent (an audit, a report to open) takes a number; only the latest may change the page. */
  const operation = useRef(0);
  const ownRequest = useRef<string | null>(null);
  /** The saved report the address stands for. Null for the form and for a report without an id. */
  const shown = useRef<number | null>(null);
  const here = useRef({ location, navigate });
  here.current = { location, navigate };

  const writeAddress = (id: number | null, keep: boolean) => {
    shown.current = id;
    const { location: current, navigate: go } = here.current;
    const params = new URLSearchParams(current.search);
    REPORT_PARAMS.forEach((name) => params.delete(name));
    if (id) params.set('audit', String(id));
    const unchanged = params.toString() === new URLSearchParams(current.search).toString();
    if (unchanged && (!keep || isKept(current.state))) return;
    go({ search: params.toString() }, { replace: true, state: keep ? KEPT : null, preventScrollReset: true });
  };

  /** Reading a saved report is free and never starts an audit. */
  const openSaved = async (id: number) => {
    const op = ++operation.current;
    shown.current = id;
    setFailure(null);
    setReport(null);
    setOpening(id);
    try {
      const [audit, list] = await Promise.all([ctrApi.getChannelAudit(id), Promise.resolve(ctrApi.listChannelAudits()).catch(() => [])]);
      if (operation.current !== op) return;
      const channelRef = (Array.isArray(list) ? list : []).find((item) => item.id === id)?.channelRef || '';
      setReport({ audit, channelRef });
      setDraft((current) => ({ channel: current.channel || channelRef, goal: goalOf(audit) }));
    } catch (error) {
      if (operation.current !== op) return;
      const status = statusOf(error);
      if (status === 401) setSignInRequired(true);
      else setFailure({
        status, code: null, technical: null, retry: { kind: 'open', id },
        message: status === 403 || status === 404 || status === 410 ? copy.errors.notYours : copy.errors.cannotOpen,
      });
    } finally {
      if (operation.current === op) setOpening(null);
    }
  };

  const run = (reference: string, goal = draft.goal) => {
    const channel = reference.trim();
    if (!channel || auditing || opening !== null) return;
    ++operation.current;
    rememberChannel(account, channel);
    if (!signedIn) { setSignInRequired(true); return; }
    setFailure(null);
    setReport(null);
    writeAddress(null, true);
    const session = startAuditSession(account, channel, goal || undefined);
    ownRequest.current = session.requestKey;
    setAuditing(isUnresolved(session));
  };

  /** Back to the form. Work that is not settled stays visible: this never cancels or replaces it. */
  const reset = () => {
    if (isUnresolved(getAuditSession(account))) {
      shown.current = null;
      setReport(null);
      return;
    }
    clearAuditSession(account);
    ++operation.current;
    setReport(null);
    setFailure(null);
    setDraft({ channel: '', goal: '' });
    setAuditing(false);
    setUnknown(false);
    setOpening(null);
    writeAddress(null, false);
  };

  useEffect(() => () => { ++operation.current; }, []);

  // The request outlives the page: this only follows the one of this account. Another
  // account starts from nothing, and never sees a report or a request of the first.
  // Before the page is painted: an audit in progress never shows the form first.
  useLayoutEffect(() => {
    ++operation.current;
    ownRequest.current = null;
    setReport(null);
    setFailure(null);
    setAuditing(false);
    setUnknown(false);
    setSignInRequired(false);
    setDraft({ channel: youtube ? readLastChannel(account) : '', goal: '' });
    const linked = readAuditId(here.current.location.search);
    if (!resolved) return;
    setOpening(null);
    if (account === 'anonymous') return;
    const follow = () => {
      const session = getAuditSession(account);
      if (!session) return;
      // A linked report stays on screen when an older request completes under it.
      if (readAuditId(here.current.location.search) !== null && ownRequest.current !== session.requestKey && session.status === 'completed') {
        setUnknown(false);
        setAuditing(false);
        return;
      }
      if (statusOf(session.error) === 401) { setSignInRequired(true); return; }
      setDraft({ channel: session.channel, goal: session.goal || '' });
      setUnknown(auditSessionState(session) === 'unknown');
      setAuditing(isUnresolved(session));
      if (session.status === 'completed' && session.result) {
        setFailure(null);
        setReport({ audit: session.result, channelRef: session.channel });
        writeAddress(reportId(session.result), true);
        void refreshQuota();
      } else if (session.status === 'failed') {
        const fallback = statusOf(session.error) === 503 ? copy.errors.unavailable : copy.errors.failed;
        setFailure({ ...plainApiError(session.error, fallback), retry: { kind: 'audit', channel: session.channel, goal: session.goal } });
        void refreshQuota();
      }
    };
    const unsubscribe = subscribeAuditSession(account, follow);
    restoreAuditSession(account);
    follow();
    if (linked !== null) void openSaved(linked);
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account, resolved]);

  // A link inside the page: to a saved report, or to the plain form.
  const lastKey = useRef(location.key);
  useEffect(() => {
    if (location.key === lastKey.current) return;
    lastKey.current = location.key;
    if (linkedId !== null) {
      if (linkedId !== shown.current && signedIn) void openSaved(linkedId);
    } else if (!isKept(location.state) || shown.current !== null) reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  useReportFixture(location.search, (audit) => setReport({ audit, channelRef: '@fixture-channel' }));

  const needsSignIn = isAnonymous || signInRequired;
  const phase: ChannelAuditPhase = report ? 'report'
    : needsSignIn ? 'signIn'
    : opening !== null ? 'opening'
    : !resolved ? 'waiting'
    : unknown ? 'unknown'
    : auditing ? 'running'
    : 'form';

  return {
    account,
    phase,
    report,
    failure,
    youtube,
    draft,
    setDraft,
    busy: auditing || opening !== null,
    auditing,
    /** The request being waited for: its channel and when it started. */
    session: auditing ? getAuditSession(account) : null,
    run,
    rerun: report?.channelRef ? () => run(report.channelRef, goalOf(report.audit)) : undefined,
    retry: () => {
      if (failure?.retry.kind === 'audit') run(failure.retry.channel, failure.retry.goal);
      else if (failure) void openSaved(failure.retry.id);
    },
    reset,
    stopWaiting: () => { if (stopWaitingForAuditSession(account)) reset(); },
    dismissFailure: () => {
      if (failure?.retry.kind === 'audit') clearAuditSession(account);
      setFailure(null);
    },
    dismissYouTube,
  };
}

export type ChannelAuditState = ReturnType<typeof useChannelAudit>;
