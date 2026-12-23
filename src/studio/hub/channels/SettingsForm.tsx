import React, { useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { updateChannel } from '../../../api/channel';
import type { Channel } from '../../../types/channel';
import { hubChannels } from '../../copy/hubChannels';
import { Button, Field, Input, Notice, toast } from '../../ui';
import { BannerField } from './BannerField';
import { putChannel } from './channelCache';
import { asFormData, valuesOf, type ChannelEdits } from './channelForm';
import { DescriptionWriter } from './DescriptionWriter';
import { HandleField } from './HandleField';
import { readKept } from './keptEdits';
import { LinkFields } from './LinkFields';
import { useChannelForm } from './useChannelForm';
import { useKeepEdits } from './useKeepEdits';

const text = hubChannels.settings;

/** What visitors see of a channel, with one button that saves it. `children` go under it, and leave with it while AI writes. */
export function SettingsForm({ channel, children }: { channel: Channel; children: React.ReactNode }) {
  const client = useQueryClient();
  const saved = useMemo(() => valuesOf(channel), [channel]);
  const form = useChannelForm({ saved, kept: readKept(channel.id), failed: text.failed });
  useKeepEdits(channel, form);
  const { values, errors, busy, changed, problem } = form;

  const send = async (changes: ChannelEdits) => {
    const { data } = await updateChannel(String(channel.id), asFormData(changes));
    putChannel(client, data);
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (changed && await form.submit(send)) toast.success(text.saved);
  };

  return (
    <DescriptionWriter form={form}>
      {(description) => (
        <>
          <form ref={form.ref} noValidate aria-label={text.form} onSubmit={(event) => { void submit(event); }} className="space-y-5 [&>:not(footer)_:is(input,button)]:scroll-mb-32">
            <BannerField form={form} saved={channel.channel_image_url} />
            <Field label={hubChannels.fields.name} error={errors.name}>
              <Input value={values.name} maxLength={255} autoComplete="off" disabled={busy} onChange={(event) => form.set({ name: event.target.value })} />
            </Field>
            <HandleField form={form} current={channel.handle} />
            {description}
            <LinkFields form={form} />
            {/* What went wrong stays with the buttons, in view while the form scrolls. */}
            <footer className="sticky bottom-0 z-10 space-y-3 bg-st-surface py-4 max-md:bottom-[calc(var(--st-tabbar)+env(safe-area-inset-bottom))]">
              {problem && <Notice tone="danger">{problem}</Notice>}
              <div className="flex flex-wrap items-center justify-end gap-2">
                {changed && !busy && <Button variant="ghost" onClick={form.discard}>{text.discard}</Button>}
                <Button type="submit" variant="solid" disabled={!changed} loading={busy}>{text.save}</Button>
              </div>
            </footer>
          </form>
          {children}
        </>
      )}
    </DescriptionWriter>
  );
}
