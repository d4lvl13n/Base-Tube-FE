import { useEffect, useRef, useState } from 'react';
import { getChannelDescription } from '../../../api/channel';
import { generateVideoDescription } from '../../../api/video';
import { editorHtmlToPlainText } from '../../../utils/descriptionText';
import { hubAssist } from '../../copy/hubAssist';

const text = hubAssist.write;

export interface DescriptionSubject {
  about: 'video' | 'channel' | 'pass';
  /** The title of the video or pass, or the name of the channel. */
  title: string;
  /** What the field holds now, as HTML: the text starts from it, and is never replaced without a click. */
  description: string;
  /** What else is known about a video. */
  context?: { tags?: string; channelName?: string; channelDescription?: string; durationSeconds?: number };
}

export interface WrittenDescription {
  /** Plain text, with its line breaks. */
  description: string;
  title?: string;
}

/** Channels and passes share one writer on the server; videos have their own, which knows more. */
async function ask({ about, title, description, context }: DescriptionSubject, keywords: string, details: string): Promise<WrittenDescription> {
  if (about !== 'video') {
    const list = keywords.split(',').map((word) => word.trim()).filter(Boolean);
    const { description: written } = await getChannelDescription(title, { keywords: list, additionalInfo: details });
    return { description: written };
  }
  const result = await generateVideoDescription({
    title,
    keywords,
    additionalInfo: details,
    existingDescription: editorHtmlToPlainText(description),
    ...context,
    channelDescription: editorHtmlToPlainText(context?.channelDescription),
    language: navigator.language,
  });
  return { description: result.description, title: result.suggestedTitle };
}

export function useWrittenDescription(subject: DescriptionSubject) {
  const [written, setWritten] = useState<WrittenDescription | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);

  const write = async ({ keywords, details }: { keywords: string; details: string }) => {
    if (!subject.title.trim()) { setError(text.nameFirst[subject.about]); return; }
    setBusy(true);
    setError('');
    try {
      const answer = await ask(subject, keywords, details);
      if (!answer.description?.trim()) throw new Error(text.failed);
      if (here.current) setWritten(answer);
    } catch {
      if (here.current) setError(text.failed);
    } finally {
      if (here.current) setBusy(false);
    }
  };

  return { written, busy, error, write };
}
