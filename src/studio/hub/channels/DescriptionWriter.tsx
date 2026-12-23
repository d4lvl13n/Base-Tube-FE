import React, { useEffect, useRef, useState } from 'react';
import { hubAssist } from '../../copy/hubAssist';
import { hubChannels } from '../../copy/hubChannels';
import { Button, RichTextField } from '../../ui';
import { Step } from '../assist/Step';
import { WriteDescription } from '../assist/WriteDescription';
import type { ChannelForm } from './useChannelForm';

/**
 * The page, or the AI that writes its description in its place: never both, never a dialog.
 * `children` receives the description field, to put where it belongs in the form.
 */
export function DescriptionWriter({ form, children }: { form: ChannelForm; children: (description: React.ReactNode) => React.ReactNode }) {
  const [writing, setWriting] = useState(false);
  const wrote = useRef(false);
  const top = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // The step starts at its top, and closing it returns to the button that opened it.
    if (writing) top.current?.scrollIntoView?.({ block: 'start' });
    else if (wrote.current) opener.current?.focus();
    wrote.current = writing;
  }, [writing]);

  const { name, description } = form.values;
  return (
    <div ref={top} className="scroll-mt-20">
      <div hidden={writing}>
        {children(
          <RichTextField
            label={hubChannels.fields.description}
            value={description}
            disabled={form.busy}
            onChange={(html) => form.set({ description: html })}
            action={<Button ref={opener} size="sm" variant="ghost" className="-mr-2" disabled={form.busy} onClick={() => setWriting(true)}>{hubAssist.write.open}</Button>}
          />,
        )}
      </div>
      <Step open={writing}>
        <WriteDescription
          about="channel"
          title={name}
          description={description}
          onBack={() => setWriting(false)}
          onUse={({ description: written }) => { if (written !== undefined) form.set({ description: written }); }}
        />
      </Step>
    </div>
  );
}
