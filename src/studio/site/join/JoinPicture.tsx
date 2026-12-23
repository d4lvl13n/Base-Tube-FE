import React, { useState, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getVideoById } from '../../../api/video';
import { useFeaturedVideos } from '../../../hooks/useHomeData';
import { Thumb } from '../../ui';
import { coverOf } from '../../video';
import type { SiteVideo } from '../video';

const WIDE = '(min-width: 1024px)';
const query = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(WIDE) : null);
const subscribe = (notify: () => void) => {
  const media = query();
  media?.addEventListener?.('change', notify);
  return () => media?.removeEventListener?.('change', notify);
};

/**
 * The video they were about to watch, or the first featured one. Only where there is room for it
 * beside the form: a phone asks the server for nothing.
 */
export const JoinPicture = ({ to }: { to: string | null }) =>
  useSyncExternalStore(subscribe, () => query()?.matches ?? false, () => false) ? <Picture to={to} /> : null;

function Picture({ to }: { to: string | null }) {
  const [failed, setFailed] = useState<readonly string[]>([]);
  const id = /^\/video\/(\d+)/.exec(to ?? '')?.[1];
  const asked = useQuery({ queryKey: ['join-video', id], queryFn: ({ signal }) => getVideoById(id!, signal), enabled: Boolean(id), staleTime: 60_000, retry: false });
  const featured = useFeaturedVideos({ enabled: !id || asked.isError || (asked.isSuccess && !coverOf(asked.data)) || failed.length > 0 });
  // A picture that cannot load leaves its place to the next video.
  const video = ([asked.data, ...(featured.data ?? [])] as Array<SiteVideo | undefined>).find((one) => one && coverOf(one) && !failed.includes(coverOf(one)!));
  return (
    <aside className="sticky top-0 h-dvh p-1.5">
      <div className="relative h-full overflow-hidden rounded-xl bg-st-well">
        {video && (
          <>
            <Thumb src={coverOf(video)} alt="" eager onError={() => setFailed((before) => [...before, coverOf(video)!])} className="absolute inset-0 aspect-auto size-full rounded-none" />
            <span aria-hidden="true" className="st-shade absolute inset-x-0 bottom-0 h-1/2" />
            <div className="absolute inset-x-0 bottom-0 p-8 xl:p-10">
              <p className="line-clamp-2 max-w-2xl text-hero font-semibold text-st-fg">{video.title}</p>
              {video.channel && <p className="mt-2 truncate text-title text-st-fg-2">{video.channel.name}</p>}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
