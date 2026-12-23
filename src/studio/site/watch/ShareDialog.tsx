import React, { useState } from 'react';
import { Mail } from 'lucide-react';
import { recordShareAction, type ShareActionPlatform } from '../../../api/shareApi';
import { EMBED_SIZES, generateEmbedCode } from '../../../utils/embed';
import { watch } from '../../copy/watch';
import { CopyField, Dialog, FacebookLogo, IconButton, Select, WhatsAppLogo, XLogo } from '../../ui';

const words = watch.share;
type Size = keyof typeof EMBED_SIZES;

export const watchUrl = (videoId: string | number) => `${window.location.origin}/video/${videoId}`;

const PLACES: ReadonlyArray<{ platform: ShareActionPlatform & keyof typeof words.places; logo: React.ReactNode; to: (url: string, title: string) => string }> = [
  { platform: 'x', logo: <XLogo />, to: (url, title) => `https://twitter.com/intent/tweet?${new URLSearchParams({ url, text: title })}` },
  { platform: 'facebook', logo: <FacebookLogo />, to: (url) => `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: url })}` },
  { platform: 'whatsapp', logo: <WhatsAppLogo />, to: (url, title) => `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}` },
  // An email program reads a "+" as it is written: spaces need their own code.
  { platform: 'email', logo: <Mail aria-hidden="true" />, to: (url, title) => `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}` },
];

/** The ways to send a video to someone. A share is counted once it really happened. */
export function ShareDialog({ open, onOpenChange, videoId, title }: { open: boolean; onOpenChange: (open: boolean) => void; videoId: string; title: string }) {
  const [size, setSize] = useState<Size>('SMALL');
  const url = watchUrl(videoId);
  const count = (platform: ShareActionPlatform) => { void recordShareAction(videoId, platform); };
  const go = ({ platform, to }: (typeof PLACES)[number]) => {
    const opened = window.open(to(url, title), '_blank');
    // A blocked window shared nothing. An email program never says: the press is all we know.
    if (opened || platform === 'email') count(platform);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={words.title}>
      <div className="space-y-6">
        <CopyField label={words.link} value={url} onCopied={() => count('copy_link')} />
        <div className="flex gap-2">
          {PLACES.map((place) => <IconButton key={place.platform} variant="secondary" label={words.on(words.places[place.platform])} onClick={() => go(place)}>{place.logo}</IconButton>)}
        </div>
        <div className="space-y-2">
          <CopyField label={words.embed} value={generateEmbedCode(videoId, title, EMBED_SIZES[size])} mono onCopied={() => count('embed')} />
          <Select aria-label={words.size} value={size} onChange={(event) => setSize(event.target.value as Size)}>
            {(Object.keys(EMBED_SIZES) as Size[]).map((option) => <option key={option} value={option}>{words.sizes[option]}</option>)}
          </Select>
        </div>
      </div>
    </Dialog>
  );
}
