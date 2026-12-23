/**
 * The AI description has to survive the editor.
 *
 * The generator returns plain text with `\n` breaks; the description field is
 * TipTap, which stores HTML; the draft PATCH (`PATCH /videos/uploads/:id`) and
 * the video update (`PUT /videos/:id`) send whatever the editor holds. If a
 * blank line or a `•` is lost anywhere along that chain, the creator's
 * description is quietly rewritten. The field itself is tested with `RichTextField`.
 */
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import {
  editorHtmlToPlainText,
  hasEditorContent,
  plainTextToEditorHtml,
} from '../descriptionText';

const AI_DESCRIPTION = [
  'Ten minutes that change how you think about on-chain video.',
  '',
  'We walk through the whole pipeline, end to end.',
  '',
  '• Direct-to-storage uploads',
  '• Token-gated playback',
  '',
  'Subscribe for a build log every week.',
  '',
  '#basetube #web3 #creators',
].join('\n');

describe('plain text <-> editor HTML', () => {
  it('round-trips a YouTube-style description exactly', () => {
    const html = plainTextToEditorHtml(AI_DESCRIPTION);

    expect(html).toContain('<p></p>'); // blank lines are real, empty paragraphs
    expect(html).toContain('<p>• Direct-to-storage uploads</p>');
    expect(editorHtmlToPlainText(html)).toBe(AI_DESCRIPTION);
  });

  it('escapes text that would otherwise be read as markup', () => {
    const text = 'Tips & tricks\n\n<not a tag>';
    const html = plainTextToEditorHtml(text);

    expect(html).toBe('<p>Tips &amp; tricks</p><p></p><p>&lt;not a tag&gt;</p>');
    expect(editorHtmlToPlainText(html)).toBe(text);
  });

  it('leaves plain text that never went through the editor alone', () => {
    expect(editorHtmlToPlainText('just words\n\nand more')).toBe('just words\n\nand more');
  });

  it('knows an empty editor from one with words in it', () => {
    expect(hasEditorContent('')).toBe(false);
    expect(hasEditorContent('<p></p>')).toBe(false);
    expect(hasEditorContent('<p><br></p>')).toBe(false);
    expect(hasEditorContent('<p>a draft</p>')).toBe(true);
  });
});

describe('TipTap serialisation', () => {
  /**
   * This is the exact chain that reaches the API: the component hands
   * `plainTextToEditorHtml` output to TipTap, and whatever `getHTML()` then
   * returns is what `PATCH /videos/uploads/:id` and `PUT /videos/:id` send.
   */
  it('keeps the blank lines and the bullets through getHTML()', () => {
    const editor = new Editor({
      extensions: [StarterKit.configure({ heading: { levels: [1, 2] } })],
      content: plainTextToEditorHtml(AI_DESCRIPTION),
      parseOptions: { preserveWhitespace: 'full' },
    });

    const saved = editor.getHTML();

    // The bullets stay literal text, not a <ul> the generator never asked for.
    expect(saved).not.toContain('<ul>');
    expect(saved).toContain('• Direct-to-storage uploads');
    expect(saved).toContain('#basetube #web3 #creators');
    // And the text that comes back out is byte-for-byte what the AI produced.
    expect(editorHtmlToPlainText(saved)).toBe(AI_DESCRIPTION);

    editor.destroy();
  });
});
