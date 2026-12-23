import React, { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import { editorHtmlToPlainText, plainTextToEditorHtml } from '../../../utils/descriptionText';
import { RichTextField } from '../RichTextField';
import { webAddress } from '../RichTextLink';

const TEXT = ['A hook.', '', '• First point', '• Second point', '', '#one #two'].join('\n');
/** What the editor used until now saved, links included. */
const saved = (content: string) => {
  const editor = new Editor({
    extensions: [StarterKit.configure({ heading: { levels: [1, 2] } }), Link.configure({ openOnClick: false, HTMLAttributes: { class: 'text-[#fa7517] underline cursor-pointer' } })],
    content,
    parseOptions: { preserveWhitespace: 'full' },
  });
  const html = editor.getHTML();
  editor.destroy();
  return html;
};

const onChange = jest.fn();
function Form({ start = '', ...rest }: { start?: string } & Partial<React.ComponentProps<typeof RichTextField>>) {
  const [value, setValue] = useState(start);
  return (
    <>
      <RichTextField label="Description" value={value} onChange={(html) => { onChange(html); setValue(html); }} {...rest} />
      <button type="button" onClick={() => setValue(plainTextToEditorHtml(TEXT))}>Replace</button>
    </>
  );
}
const field = () => screen.findByRole('textbox', { name: 'Description' });

beforeEach(() => {
  onChange.mockClear();
  // The library measures the text to place the cursor; there is no layout here.
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }) as DOMRect;
});

it('gives back text saved by the earlier editor unchanged', async () => {
  const before = saved(`${plainTextToEditorHtml(TEXT)}<h2>More</h2><blockquote><p>Said so</p></blockquote><ul><li><p>One</p></li></ul><p><a href="https://example.com">a link</a></p>`);
  render(<Form start={before} />);
  const text = await field();
  // One more character is the smallest change that makes the editor hand out its text.
  const editor = (text as unknown as { editor: Editor }).editor;
  act(() => { editor.commands.insertContentAt(editor.state.doc.content.size - 1, '!'); });
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls[0][0]).toBe(before.replace('a link</a>', 'a link!</a>'));
});

it('takes a text from outside, line breaks included, without sending it back', async () => {
  render(<Form />);
  const text = await field();
  fireEvent.click(screen.getByRole('button', { name: 'Replace' }));
  await waitFor(() => expect(text).toHaveTextContent('• First point'));
  expect(editorHtmlToPlainText((text as unknown as { editor: Editor }).editor.getHTML())).toBe(TEXT);
  expect(onChange).not.toHaveBeenCalled();
});

it('formats with named buttons that say when they are on', async () => {
  render(<Form start="<p>Hello</p>" />);
  await field();
  const bullets = screen.getByRole('button', { name: 'Bulleted list' });
  expect(bullets).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(bullets);
  await waitFor(() => expect(bullets).toHaveAttribute('aria-pressed', 'true'));
  expect(onChange).toHaveBeenLastCalledWith('<ul><li><p>Hello</p></li></ul>');
});

it('adds a link, and says when the address is not one', async () => {
  const submit = jest.fn((event: React.FormEvent) => event.preventDefault());
  render(<form onSubmit={submit}><Form start="<p></p>" /></form>);
  await field();
  fireEvent.click(screen.getByRole('button', { name: 'Link' }));
  const address = await screen.findByRole('textbox', { name: 'Link address' });
  // eslint-disable-next-line no-script-url
  fireEvent.change(address, { target: { value: 'javascript:alert(1)' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add link' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Enter a web address, like example.com.');
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.change(address, { target: { value: 'example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add link' }));
  await waitFor(() => expect(onChange).toHaveBeenCalled());
  expect(onChange.mock.calls[0][0]).toContain('href="https://example.com"');
  expect(onChange.mock.calls[0][0]).toContain('>example.com</a>');
  expect(submit).not.toHaveBeenCalled();
});

it('ties the error to the text, and turning the field off changes nothing in it', async () => {
  const { rerender } = render(<Form start="<p>Hi</p>" error="Write a description." />);
  const text = await field();
  expect(text).toHaveAccessibleDescription('Write a description.');
  rerender(<Form start="<p>Hi</p>" disabled />);
  await waitFor(() => expect(text).toHaveAttribute('contenteditable', 'false'));
  expect(onChange).not.toHaveBeenCalled();
});

it('reads a web address as a person types it', () => {
  expect(webAddress(' example.com/a ')).toBe('https://example.com/a');
  expect(webAddress('http://example.com')).toBe('http://example.com');
  expect(webAddress('mailto:me@example.com')).toBe('mailto:me@example.com');
  expect(webAddress('example.com:8080')).toBe('https://example.com:8080');
  expect(webAddress('hello')).toBeNull();
  expect(webAddress('two words.com')).toBeNull();
});
