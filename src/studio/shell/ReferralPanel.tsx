import React, { useEffect, useState } from 'react';
import { Check, Copy, UserPlus } from 'lucide-react';
import { getMyReferral } from '../../api/referral';
import type { MyReferral } from '../../types/referral';
import { shell } from '../copy/shell';
import { Button, Dialog, Field, Input } from '../ui';

const text = shell.referral;

/** Invite a creator. Hidden until the account's link is known. */
export function ReferralPanel() {
  const [data, setData] = useState<MyReferral | null>(null);
  const [open, setOpen] = useState(false);
  const [copy, setCopy] = useState<'idle' | 'copying' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    let cancelled = false;
    getMyReferral().then((referral) => { if (!cancelled) setData(referral); }).catch(() => {
      // Referral availability must not block the thumbnail workspace.
    });
    return () => { cancelled = true; };
  }, []);
  if (!data) return null;
  const copyLink = async () => {
    setCopy('copying');
    try {
      await navigator.clipboard.writeText(data.referral_link);
      setCopy('copied');
    } catch {
      setCopy('failed');
    }
  };
  const { pending, rewarded } = data.stats;
  return (
    <>
      <Button variant="ghost" size="sm" block aria-haspopup="dialog" className="justify-start gap-2.5 [&_svg]:size-4" onClick={() => { setCopy('idle'); setOpen(true); }}>
        <UserPlus aria-hidden="true" className="text-st-fg-3" />
        {text.title}
      </Button>
      <Dialog open={open} onOpenChange={setOpen} size="sm" title={text.title} description={text.reward}>
        <Button variant="solid" block loading={copy === 'copying'} aria-live="polite" onClick={copyLink}>
          {copy === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copy === 'copied' ? text.copied : text.copy}
        </Button>
        {copy === 'failed' && (
          <Field label={text.link} error={text.copyFailed} className="mt-4">
            <Input readOnly value={data.referral_link} onFocus={(event) => event.currentTarget.select()} />
          </Field>
        )}
        {(pending > 0 || rewarded > 0) && <p className="mt-4 text-ui-sm text-st-fg-2">{text.stats(pending, rewarded)}</p>}
      </Dialog>
    </>
  );
}

export default ReferralPanel;
