import React, { useEffect, useState } from 'react';
import { useCancelPassUpdate, usePassUpdate } from '../../../hooks/usePassSpaceCreator';
import { hubPassSpace } from '../../copy/hubPassSpace';
import { Button, LoadError, Notice, toast } from '../../ui';
import { hubError } from '../hubError';

const words = hubPassSpace.email;

/** The email that will tell the holders what is new, while it can still be stopped. */
export function PassUpdateLine({ passId }: { passId: string }) {
  const { data, isError, isFetching, refetch } = usePassUpdate(passId, true);
  const { mutate, isPending } = useCancelPassUpdate(passId);
  const update = data?.update;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!update) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, [update]);

  if (isError && !data) return <LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError>;
  if (!update || !update.recipients) return null;
  const stop = () => mutate(update.id, {
    onSuccess: () => { toast.success(words.stopped); },
    onError: (error) => { toast.error(hubError(error, words.stopFailed)); },
  });
  return <Notice title={words.leaves(update.recipients, Date.parse(update.sendAfter) - now)} action={<Button size="sm" loading={isPending} onClick={stop}>{words.stop}</Button>} />;
}
