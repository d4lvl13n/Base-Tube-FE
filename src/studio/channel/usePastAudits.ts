import { useCallback, useEffect, useState } from 'react';
import ctrApi from '../../api/ctr';
import type { ChannelAuditSummary } from '../../types/ctr';

/** The channel audits this account has saved, newest first, read each time the form is shown. */
export function usePastAudits(account: string, enabled: boolean) {
  const [state, setState] = useState<{ account: string; audits: ChannelAuditSummary[] | null; failed: boolean }>({ account, audits: null, failed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    Promise.resolve(ctrApi.listChannelAudits())
      .then((audits) => { if (current) setState({ account, audits: Array.isArray(audits) ? audits : [], failed: false }); })
      .catch(() => { if (current) setState((before) => ({ account, audits: before.account === account ? before.audits : null, failed: true })); });
    return () => { current = false; };
  }, [account, enabled, attempt]);
  const own = state.account === account;
  return {
    audits: own ? state.audits : null,
    failed: own && state.failed && !state.audits,
    loading: enabled && !(own && (state.audits || state.failed)),
    retry: useCallback(() => { setState((before) => ({ ...before, failed: false })); setAttempt((value) => value + 1); }, []),
  };
}
