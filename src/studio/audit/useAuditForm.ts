import { useEffect, useRef, useState } from 'react';
import type { useCTREngine } from '../../hooks/useCTREngine';
import type { AuditContext } from '../../types/ctr';
import { audit } from '../copy/audit';
import { toast } from '../ui';
import { type AuditSource, readFile, readLink, sendable, type SourceReading, youtubePreview } from './source';

type Engine = Pick<ReturnType<typeof useCTREngine>, 'auditByUrl' | 'auditByFile' | 'auditByYouTube' | 'auditProgress' | 'clearError'>;

const fromAddress = (url?: string): AuditSource | null => {
  if (!url) return null;
  const reading = readLink(url);
  return 'source' in reading ? reading.source : null;
};

/** What the creator gives an audit, and the one click that sends it. It outlives the result, so Back finds it as it was. */
export function useAuditForm(engine: Engine, initialUrl?: string) {
  const [source, setSource] = useState<AuditSource | null>(() => fromAddress(initialUrl));
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [category, setCategory] = useState('');
  const [opinions, setOpinions] = useState(false);
  const [starting, setStarting] = useState(false);
  const chooser = useRef<HTMLInputElement>(null);
  const titleInput = useRef<HTMLTextAreaElement>(null);
  const fields = useRef<HTMLFormElement>(null);
  const busy = useRef(false);
  const preview = usePreview(source);
  const working = starting || engine.auditProgress.status === 'auditing';
  // YouTube gives the title itself, and the category comes from it.
  const needsTitle = source?.kind !== 'youtube';

  // The control just used leaves with its place: the next step takes the focus. Never the paid button, which a second Enter would press.
  const before = useRef(source);
  useEffect(() => {
    if (before.current === source) return;
    before.current = source;
    if (document.activeElement && document.activeElement !== document.body) return;
    (source ? titleInput.current ?? fields.current : chooser.current)?.focus({ preventScroll: true });
  }, [source]);

  const take = (reading: SourceReading) => {
    if ('source' in reading) { setSource(reading.source); setSourceError(null); return true; }
    // The thumbnail already there stays: the refusal is about the one just dropped.
    if (source) toast.error(reading.error);
    else setSourceError(reading.error);
    return false;
  };

  const run = async () => {
    if (busy.current || working) return;
    const noTitle = needsTitle && !title.trim();
    setTitleError(noTitle ? audit.form.titleMissing : null);
    if (!source) { setSourceError(audit.source.missing); chooser.current?.focus(); return; }
    if (noTitle) { titleInput.current?.focus(); return; }
    busy.current = true;
    setStarting(true);
    const context: AuditContext = needsTitle ? { title: title.trim(), ...(category.trim() ? { niche: category.trim() } : {}) } : {};
    try {
      if (source.kind === 'file') await engine.auditByFile(await sendable(source.file), opinions, context);
      else if (source.kind === 'youtube') await engine.auditByYouTube(source.url, opinions, context);
      else await engine.auditByUrl(source.url, opinions, context);
    } finally {
      busy.current = false;
      setStarting(false);
    }
  };

  return {
    source, preview, sourceError, chooser, fields,
    takeFile: (file: File) => take(readFile(file)),
    takeLink: (text: string) => take(readLink(text)),
    clearSourceError: () => setSourceError(null),
    removeSource: () => setSource(null),
    /** A file the browser can't draw is no thumbnail: it leaves before an audit is paid for it. */
    refuseBroken: () => { if (source?.kind === 'file' && !working) { setSource(null); setSourceError(audit.source.broken); } },
    needsTitle, title, titleError, titleInput,
    setTitle: (value: string) => { setTitle(value); setTitleError(null); },
    category, setCategory,
    opinions,
    // Another price: a refusal of the previous one no longer holds.
    setOpinions: (value: boolean) => { setOpinions(value); engine.clearError(); },
    working, run,
    reset: () => { setSource(null); setSourceError(null); setTitle(''); setTitleError(null); setCategory(''); setOpinions(false); },
  };
}

export type AuditForm = ReturnType<typeof useAuditForm>;

/** The address of a picture to show for a source; null while it is being found. */
function usePreview(source: AuditSource | null): string | null {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    setPreview(null);
    if (!source) return;
    if (source.kind === 'image') { setPreview(source.url); return; }
    if (source.kind === 'file') {
      const url = URL.createObjectURL(source.file);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }
    let current = true;
    void youtubePreview(source.videoId).then((url) => { if (current) setPreview(url); });
    return () => { current = false; };
  }, [source]);
  return preview;
}
