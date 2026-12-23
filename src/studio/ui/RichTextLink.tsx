import React, { useState } from 'react';
import type { Editor } from '@tiptap/react';
import { Link as LinkIcon } from 'lucide-react';
import { cn } from '../../lib/utils';
import { richText } from '../copy/richText';
import { Button } from './Button';
import { Field, Input } from './Field';
import { IconButton } from './IconButton';
import { Popover } from './Popover';

/** `example.com` becomes a full address. Null when it is not one a page can open. */
export function webAddress(typed: string): string | null {
  const text = typed.trim();
  if (!text || /\s/.test(text)) return null;
  const full = /^(https?:\/\/|mailto:)/i.test(text) ? text : /^[a-z][a-z\d+.-]*:(?!\d)/i.test(text) ? null : `https://${text}`;
  if (!full) return null;
  try {
    const { protocol, hostname } = new URL(full);
    return protocol === 'mailto:' || hostname.includes('.') ? full : null;
  } catch {
    return null;
  }
}

/** Adds, changes or removes the link under the cursor. */
export function RichTextLink({ editor, disabled }: { editor: Editor; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [address, setAddress] = useState('');
  const [wrong, setWrong] = useState(false);
  const on = editor.isActive('link');

  const toggle = (next: boolean) => {
    if (next) { setAddress(editor.getAttributes('link').href ?? ''); setWrong(false); }
    setOpen(next);
  };
  const apply = () => {
    const href = webAddress(address);
    if (!href) { setWrong(true); return; }
    setOpen(false);
    const chain = editor.chain().focus();
    // Nothing selected: the address itself becomes the text of the link.
    if (editor.state.selection.empty && !on) chain.insertContent({ type: 'text', text: address.trim(), marks: [{ type: 'link', attrs: { href } }] }).run();
    else chain.extendMarkRange('link').setLink({ href }).run();
  };

  return (
    <Popover
      label={richText.link}
      open={open}
      onOpenChange={toggle}
      trigger={(
        <IconButton size="sm" tooltip={false} label={richText.link} aria-pressed={on} disabled={disabled} className={cn(on && 'bg-st-fill-active text-st-fg')}>
          <LinkIcon aria-hidden="true" />
        </IconButton>
      )}
    >
      {/* The panel is drawn elsewhere, but its events still reach the form around the field. */}
      <form noValidate onSubmit={(event) => { event.preventDefault(); event.stopPropagation(); apply(); }}>
        <Field label={richText.linkAddress} error={wrong && richText.linkWrong}>
          <Input inputMode="url" autoComplete="off" value={address} placeholder={richText.linkPlaceholder} onChange={({ target }) => { setAddress(target.value); setWrong(false); }} />
        </Field>
        <div className="mt-3 flex justify-end gap-2">
          {on && <Button size="sm" variant="ghost" onClick={() => { setOpen(false); editor.chain().focus().extendMarkRange('link').unsetLink().run(); }}>{richText.linkRemove}</Button>}
          <Button size="sm" variant="solid" type="submit">{richText.linkAdd}</Button>
        </div>
      </form>
    </Popover>
  );
}
