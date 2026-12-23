import React, { useEffect, useState } from 'react';
import { hubChannels } from '../../copy/hubChannels';
import { Button, InfoTip, Notice, YouTubeLogo } from '../../ui';
import { goToYouTube } from './youtubeTrip';

const text = hubChannels.start;

/**
 * The channel made from YouTube, in one click. Only for an account without a channel: with one,
 * the server would replace that channel's name and banner instead of making another.
 */
export function YouTubeStart() {
  const [leaving, setLeaving] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    // Back from Google with the browser's Back button: the page returns exactly as it was left.
    const restored = (event: PageTransitionEvent) => { if (event.persisted) setLeaving(false); };
    window.addEventListener('pageshow', restored);
    return () => window.removeEventListener('pageshow', restored);
  }, []);

  const start = async () => {
    setLeaving(true);
    setFailed(false);
    try {
      await goToYouTube();
    } catch {
      setLeaving(false);
      setFailed(true);
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-2xl bg-st-raised px-5 py-4">
        <span className="flex min-w-0 items-center gap-2.5 text-ui font-medium text-st-fg">
          <YouTubeLogo label="" className="h-4 w-auto shrink-0" />
          {text.youtube}
          <InfoTip label={text.youtube}>{text.youtubeInfo}</InfoTip>
        </span>
        <Button loading={leaving} onClick={() => void start()}>{hubChannels.youtube.connect}</Button>
      </div>
      {failed && <Notice tone="danger">{hubChannels.youtube.didNotOpen}</Notice>}
    </div>
  );
}
