import React, { useEffect, useRef } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import { Bold, Italic, List, ListOrdered, Quote } from 'lucide-react';
import { cn } from '../../lib/utils';
import { richText } from '../copy/richText';
import { IconButton } from './IconButton';
import { RichTextLink } from './RichTextLink';

export interface RichTextEditorProps {
  /** HTML. */
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  disabled?: boolean;
  label: string;
  labelledBy: string;
  describedBy?: string;
}

/** Saved inside the creator's text and used by the pages that show it, so it stays as it always was. */
// design-check: allow part of the saved text, not of this screen
const SAVED_LINK_CLASS = 'text-[#fa7517] underline cursor-pointer';

/** Keeps blank lines: the text comes out as it went in. */
const PARSE = { preserveWhitespace: 'full' } as const;

const EXTENSIONS = [
  StarterKit.configure({ heading: { levels: [1, 2] } }),
  Link.configure({ openOnClick: false, HTMLAttributes: { class: SAVED_LINK_CLASS } }),
];

const TOOLS = [
  { mark: 'bold', label: richText.bold, icon: Bold, run: (editor: Editor) => editor.chain().focus().toggleBold().run() },
  { mark: 'italic', label: richText.italic, icon: Italic, run: (editor: Editor) => editor.chain().focus().toggleItalic().run() },
  { mark: 'bulletList', label: richText.bullets, icon: List, run: (editor: Editor) => editor.chain().focus().toggleBulletList().run() },
  { mark: 'orderedList', label: richText.numbers, icon: ListOrdered, run: (editor: Editor) => editor.chain().focus().toggleOrderedList().run() },
  { mark: 'blockquote', label: richText.quote, icon: Quote, run: (editor: Editor) => editor.chain().focus().toggleBlockquote().run() },
];

/** Two selectors deep, to win over the look the rest of the site gives this library. */
const TEXT =
  '[&_.ProseMirror]:min-h-36 [&_.ProseMirror]:px-3 [&_.ProseMirror]:py-2.5 [&_.ProseMirror]:text-ui [&_.ProseMirror]:leading-relaxed [&_.ProseMirror]:text-st-fg [&_.ProseMirror]:outline-none ' +
  '[&_.ProseMirror_a]:text-st-fg [&_.ProseMirror_blockquote]:border-0 [&_.ProseMirror_blockquote]:text-st-fg-2 ' +
  '[&_.ProseMirror_h1]:mb-1 [&_.ProseMirror_h1]:text-title [&_.ProseMirror_h2]:mb-1 [&_.ProseMirror_h2]:text-ui [&_.ProseMirror_h2]:font-semibold ' +
  '[&_.ProseMirror_p.is-editor-empty:first-child::before]:text-st-fg-3';

/** The editor inside `RichTextField`, loaded on demand. */
export default function RichTextEditor({ value, onChange, placeholder = '', disabled = false, label, labelledBy, describedBy }: RichTextEditorProps) {
  // The last text this editor gave out. Only a text that comes from elsewhere replaces the
  // content: writing never does, which would move the cursor.
  const emitted = useRef(value);
  const editor = useEditor({
    extensions: [...EXTENSIONS, Placeholder.configure({ placeholder })],
    content: value,
    editable: !disabled,
    parseOptions: PARSE,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-labelledby': labelledBy,
        ...(describedBy && { 'aria-describedby': describedBy, 'aria-invalid': 'true' }),
      },
    },
    onUpdate: ({ editor: current }) => {
      emitted.current = current.getHTML();
      onChange(emitted.current);
    },
  });

  useEffect(() => {
    if (!editor || value === emitted.current) return;
    emitted.current = value;
    editor.commands.setContent(value ?? '', false, PARSE);
  }, [value, editor]);
  // `false`: turning the field off is not a change of its text.
  useEffect(() => { editor?.setEditable(!disabled, false); }, [disabled, editor]);

  if (!editor) return null;
  return (
    <>
      <div role="group" aria-label={richText.toolbar(label)} className="flex flex-wrap gap-0.5 border-b border-st-line p-1">
        {TOOLS.map(({ mark, label: name, icon: Icon, run }) => {
          const on = editor.isActive(mark);
          return (
            <IconButton key={mark} size="sm" label={name} aria-pressed={on} disabled={disabled} onClick={() => run(editor)} className={cn(on && 'bg-st-fill-active text-st-fg')}>
              <Icon aria-hidden="true" />
            </IconButton>
          );
        })}
        <RichTextLink editor={editor} disabled={disabled} />
      </div>
      <EditorContent editor={editor} className={cn('max-h-80 overflow-y-auto overscroll-contain', TEXT)} />
    </>
  );
}
