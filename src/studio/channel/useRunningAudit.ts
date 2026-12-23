import { useLayoutEffect, useState } from 'react';
import { type AuditSession, getAuditSession, restoreAuditSession, subscribeAuditSession } from '../../hooks/channelAuditSession';

/** The channel audit this account asked for in this tab, followed from any page. Following it never starts one. */
export function useRunningAudit(account: string): AuditSession | null {
  const [session, setSession] = useState(() => getAuditSession(account));
  // Before the page is painted: work in progress is there from the first image.
  useLayoutEffect(() => {
    const follow = () => setSession(getAuditSession(account));
    const stop = subscribeAuditSession(account, follow);
    restoreAuditSession(account);
    follow();
    return stop;
  }, [account]);
  return session?.accountId === account ? session : null;
}
