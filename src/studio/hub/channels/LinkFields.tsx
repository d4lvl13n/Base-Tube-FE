import React from 'react';
import { hubChannels } from '../../copy/hubChannels';
import { Field, Input } from '../../ui';
import { asLink, LINKS } from './channelForm';
import type { ChannelForm } from './useChannelForm';

const text = hubChannels.fields;

/** Where else the creator can be found. A link typed without "https://" is completed when the field is left. */
export function LinkFields({ form }: { form: ChannelForm }) {
  return (
    <fieldset className="min-w-0 space-y-4">
      <legend className="sr-only">{text.links}</legend>
      {LINKS.map((link) => (
        <Field key={link} label={text[link]} error={form.errors[link]}>
          <Input
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder={text.placeholders[link]}
            value={form.values[link]}
            disabled={form.busy}
            onChange={(event) => form.set({ [link]: event.target.value })}
            onBlur={() => {
              const typed = form.values[link];
              const full = asLink(typed);
              if (full === null) form.flag({ [link]: text.linkWrong });
              else if (full !== typed) form.set({ [link]: full });
            }}
          />
        </Field>
      ))}
    </fieldset>
  );
}
