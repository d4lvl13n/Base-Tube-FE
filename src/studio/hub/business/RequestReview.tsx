import React, { useState } from 'react';
import { useRequestPassSalesReview } from '../../../hooks/useCreatorBusiness';
import { plainApiError } from '../../../utils/plainApiError';
import { common } from '../../copy/common';
import { hubBusiness } from '../../copy/hubBusiness';
import { Button, Dialog, Field, Notice, Textarea, toast } from '../../ui';
import { screenWords } from './businessFormat';

const words = hubBusiness.readiness.review;
/** The server refuses longer messages. */
const MAX_MESSAGE = 1000;

/** BaseTube stopped this channel's pass sales: ask it to look again. */
export function RequestReview({ channelId }: { channelId: number }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const { mutate, isPending, error, reset } = useRequestPassSalesReview();

  const show = (next: boolean) => { if (next) reset(); setOpen(next); };
  const send = () => mutate(
    { channelId, message: message.trim() || undefined },
    { onSuccess: (answer) => { toast.success(screenWords(answer.message)); setOpen(false); } },
  );
  return (
    <>
      <Button size="sm" onClick={() => show(true)}>{words.request}</Button>
      <Dialog
        open={open}
        onOpenChange={show}
        locked={isPending}
        title={words.request}
        footer={<><Button disabled={isPending} onClick={() => show(false)}>{common.cancel}</Button><Button variant="solid" loading={isPending} onClick={send}>{words.send}</Button></>}
      >
        <div className="space-y-4">
          <Field label={words.message} info={words.info}>
            <Textarea rows={4} maxLength={MAX_MESSAGE} value={message} onChange={(event) => setMessage(event.target.value)} />
          </Field>
          {Boolean(error) && <Notice tone="danger">{plainApiError(error, words.failed).message}</Notice>}
        </div>
      </Dialog>
    </>
  );
}
