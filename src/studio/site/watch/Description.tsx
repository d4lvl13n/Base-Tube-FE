import React, { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { descriptionToPlainText } from '../../../utils/descriptionText';
import { common } from '../../copy/common';
import { Button, cn } from '../../ui';
import { searchAddress } from '../search/useSearchBox';

/**
 * What a creator wrote about a video or a channel, as it was written.
 *
 * The editor stores one `<p>` per line, an empty `<p></p>` per blank line, and bullets as plain
 * text; older ones are plain text. Both are read back to lines and drawn as elements: nothing in a
 * description is ever taken as markup, so there is nothing to clean.
 */

/** A bullet line, whichever glyph the creator (or the generator) used. */
// design-check: allow the marks creators type, not words of ours
const BULLET_PATTERN = /^\s*[•·▪‣-]\s+/;

/** A line that is nothing but hashtags — YouTube's trailing tag line. */
const HASHTAG_LINE_PATTERN = /^#[\wÀ-ɏЀ-ӿ-]+(\s+#[\wÀ-ɏЀ-ӿ-]+)*$/;

/**
 * Only an explicit scheme is autolinked.
 *
 * A bare `www.` had to be given a scheme to be usable, which means guessing
 * `https://` on the creator's behalf — and it also caught things that were
 * never links, like `www.something` written mid-sentence. If a creator wants
 * a link, they write the scheme.
 */
const URL_PATTERN = /https?:\/\/[^\s<>]+/gi;

/** Punctuation a sentence puts after a URL that is not part of it. */
const TRAILING_PUNCTUATION = /[.,;:!?)\]}'"»]+$/;

type Block =
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'list'; items: string[] }
  | { kind: 'hashtags'; tags: string[] };

/** More than this is folded behind "Show more". */
const MAX_COLLAPSED_LINES = 4;

/** One unbroken paragraph is a single line, however long. */
const MAX_COLLAPSED_CHARS = 600;

/** Lines -> blocks. Blank lines end a block; bullet runs become one list. */
export function parseDescriptionBlocks(plain: string): Block[] {
  const lines = plain.split('\n');
  const blocks: Block[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ kind: 'paragraph', lines: paragraph });
      paragraph = [];
    }
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.replace(/\s+$/, '');
    if (!line.trim()) {
      flushParagraph();
      return;
    }

    if (BULLET_PATTERN.test(line)) {
      flushParagraph();
      const item = line.replace(BULLET_PATTERN, '');
      const previous = blocks[blocks.length - 1];
      if (previous && previous.kind === 'list') previous.items.push(item);
      else blocks.push({ kind: 'list', items: [item] });
      return;
    }

    // Only the *last* line of the description is treated as a tag line; a
    // hashtag mid-sentence is just a word the creator wrote.
    const isLastContentLine = lines.slice(index + 1).every((rest) => !rest.trim());
    if (isLastContentLine && HASHTAG_LINE_PATTERN.test(line.trim())) {
      flushParagraph();
      blocks.push({
        kind: 'hashtags',
        tags: line.trim().split(/\s+/).map((tag) => tag.replace(/^#/, '')),
      });
      return;
    }

    paragraph.push(line);
  });

  flushParagraph();
  return blocks;
}

/** How many rendered lines a block takes, for the "is this long?" question. */
function blockLineCount(block: Block): number {
  if (block.kind === 'paragraph') return block.lines.length;
  if (block.kind === 'list') return block.items.length;
  return 1;
}

/** Text with its URLs turned into links, as elements and never as markup. `rel` says how far we vouch for them. */
export function linkify(text: string, rel = 'noopener noreferrer', pattern: RegExp = URL_PATTERN): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let from = 0;
  for (const match of Array.from(text.matchAll(pattern))) {
    const url = match[0].replace(TRAILING_PUNCTUATION, '');
    const at = match.index ?? 0;
    if (at > from) nodes.push(text.slice(from, at));
    nodes.push(<a key={at} href={url} target="_blank" rel={rel} className="break-all rounded-sm text-st-fg underline decoration-st-line-strong underline-offset-2 transition-colors duration-150 hover:decoration-st-fg">{url}</a>);
    from = at + url.length;
  }
  if (from < text.length) nodes.push(text.slice(from));
  return nodes;
}

function DescriptionBlock({ block }: { block: Block }) {
  if (block.kind === 'list') {
    return <ul className="list-disc space-y-1 pl-5 marker:text-st-fg-3">{block.items.map((item, index) => <li key={index} className="whitespace-pre-wrap break-words">{linkify(item)}</li>)}</ul>;
  }
  if (block.kind === 'hashtags') {
    return <p className="flex flex-wrap gap-x-3 gap-y-1">{block.tags.map((tag) => <Link key={tag} to={searchAddress(`#${tag}`)} className="rounded-sm text-st-fg-2 transition-colors duration-150 hover:text-st-fg">#{tag}</Link>)}</p>;
  }
  return <p className="whitespace-pre-wrap break-words">{linkify(block.lines.join('\n'))}</p>;
}

/** Folded to its opening when it is long, unless it is `open`: it has a place of its own. With nothing written, nothing is drawn. */
export function Description({ content, open: always = false, className }: { content?: string | null; open?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const plain = useMemo(() => descriptionToPlainText(content ?? undefined).trim(), [content]);
  const blocks = useMemo(() => parseDescriptionBlocks(plain), [plain]);
  if (!blocks.length) return null;
  const long = !always && (blocks.reduce((sum, block) => sum + blockLineCount(block), 0) > MAX_COLLAPSED_LINES || plain.length > MAX_COLLAPSED_CHARS);
  const folded = long && !open;
  return (
    <div className={cn('text-ui text-st-fg-2', className)}>
      {/* The first block alone, and cut when it is long by itself. */}
      <div id={id} className={folded ? 'line-clamp-3' : 'space-y-3'}>{(folded ? blocks.slice(0, 1) : blocks).map((block, index) => <DescriptionBlock key={index} block={block} />)}</div>
      {long && <Button size="sm" variant="ghost" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="-ml-2.5 mt-1.5">{open ? common.showLess : common.showMore}</Button>}
    </div>
  );
}
