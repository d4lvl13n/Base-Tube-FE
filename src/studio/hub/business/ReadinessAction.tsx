import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { passApi } from '../../../api/pass';
import { youtubeAuthApi } from '../../../api/youtubeAuth';
import { plainApiError } from '../../../utils/plainApiError';
import { queryKeys } from '../../../utils/queryKeys';
import { hubBusiness } from '../../copy/hubBusiness';
import type { ChannelReadiness, ReadinessItem } from '../../../types/creatorBusiness';
import { Button, buttonClass, ButtonLink, ConfirmDialog, Notice, toast } from '../../ui';
import { contactHref } from './businessFormat';
import { RequestReview } from './RequestReview';
import { StripeAccount } from './StripeAccount';

const words = hubBusiness.readiness;

/** Leaves for Google's sign-in, which comes back to the Business page. */
function ConnectYouTube({ label, lead }: { label: string; lead: boolean }) {
  const start = useMutation({
    mutationFn: () => youtubeAuthApi.startOAuth('business'),
    onSuccess: (url) => { window.location.href = url; },
  });
  return (
    <div className="space-y-3">
      <Button size="sm" variant={lead ? 'solid' : 'secondary'} loading={start.isPending} onClick={() => start.mutate()}>{label}</Button>
      {start.isError && <Notice tone="danger">{plainApiError(start.error, words.youtubeFailed).message}</Notice>}
    </div>
  );
}

type Payout = 'fiat' | 'crypto';
const PAYOUTS: ReadonlyArray<{ choice: Payout; button: string; title: (pass: string) => string; line: string; action: string }> = [
  { choice: 'fiat', button: words.payout.card, title: words.payout.cardTitle, line: words.payout.cardLine, action: words.payout.cardAction },
  { choice: 'crypto', button: words.payout.crypto, title: words.payout.cryptoTitle, line: words.payout.cryptoLine, action: words.payout.cryptoAction },
];

/** Older published passes that never said how they pay: once per pass, and for good. */
function ChoosePayout({ passes }: { passes: ReadinessItem['passes'] }) {
  const client = useQueryClient();
  const [asked, setAsked] = useState<{ passId: string; title: string; payout: (typeof PAYOUTS)[number] }>();
  const [open, setOpen] = useState(false);

  const save = async () => {
    if (!asked) return;
    try {
      await passApi.updateDraftPass(asked.passId, { creator_settlement_preference: asked.payout.choice });
      toast.success(words.payout.saved);
    } finally {
      void client.invalidateQueries({ queryKey: queryKeys.creatorBusiness.all });
    }
  };
  return (
    <>
      <ul className="space-y-3">
        {passes.map(({ passId, title: given }) => {
          const title = given || hubBusiness.untitledPass;
          return (
            <li key={passId} className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 flex-1 basis-40 truncate text-ui-sm text-st-fg">{title}</span>
              {PAYOUTS.map((payout) => (
                <Button key={payout.choice} size="sm" aria-label={words.payout.choose(payout.button, title)} onClick={() => { setAsked({ passId, title, payout }); setOpen(true); }}>
                  {payout.button}
                </Button>
              ))}
            </li>
          );
        })}
      </ul>
      {asked && (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          tone="solid"
          title={asked.payout.title(asked.title)}
          description={`${asked.payout.line} ${words.payout.final}`}
          action={asked.payout.action}
          onConfirm={save}
          failed={(error) => plainApiError(error, words.payout.failed).message}
        />
      )}
    </>
  );
}

/** The button that does one step, when there is something the creator can do. */
export function ReadinessAction({ item, channel, lead }: { item: ReadinessItem; channel: ChannelReadiness; lead: boolean }) {
  const { action } = item;
  if (!action) return null;
  switch (action.kind) {
    case 'connect_youtube':
      return <ConnectYouTube label={action.label} lead={lead} />;
    case 'start_stripe':
    case 'resume_stripe':
      return <StripeAccount channelId={channel.channelId} returnTo="business" explained />;
    case 'choose_payout':
      return <ChoosePayout passes={item.passes} />;
    case 'request_review':
      return (
        <div className="flex flex-wrap gap-2">
          <RequestReview channelId={channel.channelId} />
          <a href={contactHref(words.mailSubject(channel.channelName))} className={buttonClass({ size: 'sm', variant: 'ghost' })}>{words.writeToUs}</a>
        </div>
      );
    case 'publish_pass':
    case 'create_pass':
      return action.href ? <ButtonLink size="sm" variant={lead ? 'primary' : 'secondary'} to={action.href}>{action.label}</ButtonLink> : null;
    case 'contact_basetube':
      return action.href ? <a href={action.href} className={buttonClass({ size: 'sm' })}>{action.label}</a> : null;
    default:
      return null;
  }
}
