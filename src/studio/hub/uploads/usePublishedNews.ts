import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { hubUploads } from '../../copy/hubUploads';
import { toast } from '../../ui';
import { displayTitle } from './draftStatus';

/** Says that a video was published, even when another draft is open by then. */
export function usePublishedNews(items: readonly WorkspaceDraft[]) {
  const navigate = useNavigate();
  // What was published before the page opened is not news.
  const told = useRef<Set<string>>();
  useEffect(() => {
    const published = items.filter(({ runtime }) => runtime.publishedJustNow);
    if (told.current) {
      for (const draft of published) {
        if (told.current.has(draft.key)) continue;
        const videoId = draft.record.server?.videoId;
        toast.success(hubUploads.publish.done(displayTitle(draft)), videoId ? { action: { label: hubUploads.publish.view, onClick: () => navigate(`/video/${videoId}`) } } : undefined);
      }
    }
    told.current = new Set(published.map(({ key }) => key));
  }, [items, navigate]);
}
