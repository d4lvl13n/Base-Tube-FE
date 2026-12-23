import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useCreateChannel } from '../../../hooks/useCreateChannel';
import type { Channel } from '../../../types/channel';
import { hubChannels } from '../../copy/hubChannels';
import { Button, Disclosure, Field, Input, Notice } from '../../ui';
import { BannerField } from './BannerField';
import { putChannel } from './channelCache';
import { asFormData, EMPTY, type ChannelEdits, type ChannelField } from './channelForm';
import { DescriptionWriter } from './DescriptionWriter';
import { HandleField } from './HandleField';
import { LinkFields } from './LinkFields';
import { useChannelForm } from './useChannelForm';

const text = hubChannels.start;
const REQUIRED: ChannelField[] = ['name', 'handle'];

/** A new channel: a name and a handle. The rest can wait, and lives in the channel's settings afterwards. */
export function CreateChannelForm({ onCreated }: { onCreated: (channel: Channel) => void }) {
  const client = useQueryClient();
  const { createChannel } = useCreateChannel();
  const form = useChannelForm({ saved: EMPTY, handleFollowsName: true, failed: text.failed });
  const { values, errors, busy, problem } = form;

  // An error inside the closed part opens it, and it stays open while it is corrected.
  const [more, setMore] = useState(false);
  const hidden = Object.keys(errors).some((field) => !REQUIRED.includes(field as ChannelField));
  useEffect(() => { if (hidden) setMore(true); }, [hidden]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    void form.submit(async (changes: ChannelEdits) => {
      const channel = await createChannel(asFormData(changes));
      putChannel(client, channel);
      onCreated(channel);
    });
  };

  return (
    <DescriptionWriter form={form}>
      {(description) => (
        <form ref={form.ref} noValidate aria-label={hubChannels.create} onSubmit={submit} className="space-y-5">
          <Field label={hubChannels.fields.name} error={errors.name}>
            <Input value={values.name} maxLength={255} autoComplete="off" disabled={busy} onChange={(event) => form.set({ name: event.target.value })} />
          </Field>
          <HandleField form={form} offerIdeas />
          <Disclosure summary={text.more} defaultOpen={more || hidden}>
            <div className="space-y-5">
              <BannerField form={form} />
              {description}
              <LinkFields form={form} />
            </div>
          </Disclosure>
          {problem && <Notice tone="danger">{problem}</Notice>}
          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={busy}>{hubChannels.create}</Button>
          </div>
        </form>
      )}
    </DescriptionWriter>
  );
}
