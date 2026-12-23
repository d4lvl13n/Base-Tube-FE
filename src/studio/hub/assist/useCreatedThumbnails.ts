import { useEffect, useRef, useState } from 'react';
import { useAIthumbnail } from '../../../hooks/useAIthumbnail';
import type { ThumbnailJob } from '../../../api/thumbnail';
import type { ThumbnailEditVersion } from '../../../components/common/PreciseThumbnailEditor';
import type { ThumbnailGenerationOptions, ThumbnailOutputFormat } from '../../../types/thumbnail';
import { editorHtmlToPlainText } from '../../../utils/descriptionText';
import { hubAssist } from '../../copy/hubAssist';
import { followThumbnailJob } from './followThumbnailJob';
import { thumbnailError } from './thumbnailError';

const text = hubAssist.thumbnail;

/** Rounds after the first one with the same settings: a daily limit is easily spent by clicking again. */
const EXTRA_ROUNDS = 3;

export interface ThumbnailVideo {
  /** Absent while the video is not saved yet. */
  videoId?: number;
  title: string;
  /** HTML. */
  description: string;
}

export interface ThumbnailBriefFields {
  hook: string;
  idea: string;
  format: ThumbnailOutputFormat;
  style: string;
  photo: File | null;
}

export interface CreatedThumbnail extends ThumbnailEditVersion {
  key: string;
  name: string;
  format: ThumbnailOutputFormat;
}

/** The images at once, or the number of a job that makes them. */
interface Answer {
  data?: ThumbnailJob['result'];
  jobId?: string;
}

/** Creates thumbnails only when `create` is called. What was created stays until the panel closes. */
export function useCreatedThumbnails({ videoId, title, description }: ThumbnailVideo) {
  const { generateForVideo, generateFromPrompt, generateWithReference, refineThumbnail, isRefiningThumbnail } = useAIthumbnail();
  const [created, setCreated] = useState<CreatedThumbnail[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const rounds = useRef({ settings: '', count: 0 });
  const here = useRef(true);
  const waiting = useRef<AbortController | null>(null);
  useEffect(() => { here.current = true; return () => { here.current = false; waiting.current?.abort(); }; }, []);

  const request = ({ hook, idea, format, style, photo }: ThumbnailBriefFields): Promise<Answer> => {
    const words = editorHtmlToPlainText(description);
    const own = idea.trim();
    const options: ThumbnailGenerationOptions = {
      style,
      background: 'auto',
      size: format,
      n: 3,
      distinctConcepts: true,
      creatorBrief: { title: (own || title).slice(0, 500), description: words.slice(0, 3000), creatorHook: hook },
    };
    const prompt = own || `Create a thumbnail for the video titled ${JSON.stringify(title)}. Context: ${words.slice(0, 1500)}`;
    if (photo) return generateWithReference({ ...options, referenceImage: photo, customPrompt: prompt, referenceRole: 'subject', quality: 'medium', async: true }) as Promise<Answer>;
    if (videoId && !own) return generateForVideo(videoId, options) as Promise<Answer>;
    return generateFromPrompt({ ...options, prompt }) as Promise<Answer>;
  };

  /** Resolves with the first new thumbnail, or null when there is none. */
  const create = async (fields: ThumbnailBriefFields): Promise<CreatedThumbnail | null> => {
    if (busy) return null;
    if (!title.trim() && !fields.idea.trim() && !fields.photo) { setError(text.nothingToShow); return null; }
    const { photo, ...rest } = fields;
    const settings = JSON.stringify([rest, title, description, photo && [photo.name, photo.size, photo.lastModified]]);
    const same = rounds.current.settings === settings ? rounds.current.count : 0;
    if (same > EXTRA_ROUNDS) { setError(text.roundsUsed); return null; }
    setBusy(true);
    setError('');
    try {
      const answer = await request(fields);
      if (!here.current) return null;
      waiting.current = new AbortController();
      const data = answer.jobId && !answer.data ? await followThumbnailJob(answer.jobId, waiting.current.signal) : answer.data;
      if (!here.current) return null;
      const items: NonNullable<NonNullable<ThumbnailJob['result']>['thumbnails']> = data?.thumbnails ?? (data?.thumbnailUrl ? [{ thumbnailUrl: data.thumbnailUrl }] : []);
      if (!items.length) { setError(hubAssist.thumbnailErrors.failed); return null; }
      rounds.current = { settings, count: same + 1 };
      const made = items.map((item, index): CreatedThumbnail => ({
        key: item.thumbnailUrl,
        id: item.id,
        imageUrl: item.thumbnailUrl,
        editing: item.editing,
        name: item.conceptName || text.unnamed(index + 1),
        format: fields.format,
      }));
      setCreated((previous) => [...made, ...previous]);
      setError(items.find((item) => item.adjustmentError)?.adjustmentError ?? '');
      return made[0];
    } catch (failure) {
      if (here.current) setError(thumbnailError(failure));
      return null;
    } finally {
      if (here.current) setBusy(false);
    }
  };

  /** An edit replaces its thumbnail in the list; the editor keeps the way back. */
  const replace = (key: string, version: ThumbnailEditVersion) =>
    setCreated((previous) => previous.map((item) => (item.key === key ? { ...item, ...version, key } : item)));

  /** One AI change to a thumbnail. An image with a separate text layer is known by its number, any other by its address. */
  const refine = async (version: ThumbnailEditVersion, instruction: string, format: ThumbnailOutputFormat): Promise<ThumbnailEditVersion> => {
    const { data } = await refineThumbnail({
      instruction,
      thumbnailId: version.editing ? version.id : undefined,
      imageUrl: version.editing ? undefined : version.imageUrl,
      size: format,
      quality: 'high',
      background: 'auto',
    });
    return { id: data.id, imageUrl: data.thumbnailUrl, shareUrl: data.shareUrl, conversation: data.conversation };
  };

  return { created, busy, error, create, replace, refine, refining: isRefiningThumbnail };
}
