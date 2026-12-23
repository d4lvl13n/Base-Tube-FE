import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getVideoEmbed } from '../../api/embed';
import { site } from '../copy/site';
import { watch } from '../copy/watch';
import { Spinner } from '../ui';
import '../ui/studio.css';
import VideoPlayer from './VideoPlayer';

/** The player alone, inside another website. */
export default function EmbedPage() {
  const { videoId = '' } = useParams<{ videoId: string }>();
  const { data: video, isPending } = useQuery({ queryKey: ['videoEmbed', videoId], queryFn: () => getVideoEmbed(videoId), retry: 1 });
  useEffect(() => { document.title = video?.title || site.product; }, [video]);
  // The page around the frame can read what plays in it.
  useEffect(() => {
    if (video) window.parent.postMessage({ type: 'video-metadata', data: { title: video.title, duration: video.duration, thumbnail_url: video.thumbnail_url } }, '*');
  }, [video]);
  return (
    <main className="studio fixed inset-0 grid place-items-center bg-st-well">
      {video ? <VideoPlayer key={video.id} src={video.video_url} video_url={video.video_url} video_urls={video.video_urls} thumbnail_path={video.thumbnail_url} thumbnail_url={video.thumbnail_url} duration={video.duration} videoId={String(video.id)} />
        : isPending ? <Spinner className="size-6" /> : <p role="alert" className="p-4 text-center text-ui text-st-fg">{watch.missing}</p>}
    </main>
  );
}
