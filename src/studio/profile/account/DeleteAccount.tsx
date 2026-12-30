import React, { useState } from 'react';
import { useClerk, useReverification } from '@clerk/clerk-react';
import { isReverificationCancelledError } from '@clerk/clerk-react/errors';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { deleteMyAccount } from '../../../api/profile';
import { profile } from '../../copy/profile';
import { Button, ConfirmDialog, Notice, toast } from '../../ui';
import { profileError } from '../profileError';

const text = profile.removal;

/** The end of an account opened with an email. Our server decides: it refuses while customers hold its passes. */
export function DeleteAccount({ className }: { className?: string }) {
  const { signOut, session } = useClerk();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();
  const erase = useReverification(async () => {
    // The request must carry the check of who is asking, once it is passed.
    await session?.getToken({ skipCache: true });
    return deleteMyAccount();
  });

  const run = async () => {
    setFailed(undefined);
    setBusy(true);
    try {
      const answer = await erase();
      // Clerk asked who is there, and was still not satisfied: nothing was erased.
      if ((answer as { success?: unknown } | null)?.success !== true) throw new Error('Not deleted');
      // The sign-in is gone on the server already.
      await signOut().catch(() => undefined);
      client.clear();
      toast.success(text.done);
      navigate('/', { replace: true });
    } catch (error) {
      if (!isReverificationCancelledError(error)) setFailed(profileError(error, text.failed));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={className}>
      {failed && <Notice tone="danger" className="mb-4">{failed}</Notice>}
      <Button variant="danger" loading={busy} onClick={() => setAsking(true)}>{text.action}</Button>
      {/* It closes before the work starts: Clerk may open its own window to check who is asking. */}
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={text.title}
        description={text.body}
        type={{ label: text.type, word: text.word }}
        action={text.action}
        onConfirm={() => { void run(); }}
        failed={text.failed}
      />
    </section>
  );
}
