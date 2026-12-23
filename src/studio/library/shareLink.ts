import { library } from '../copy/library';

export interface SharedImage {
  id: string | number;
  shareUrl?: string | null;
}

/** The public page of an image on this site; never the address of the file itself. */
export function shareLink(image: SharedImage, origin = window.location.origin): string {
  const fallback = `${origin}${/^\d+$/.test(String(image.id)) ? `/thumbnail-gallery?thumbnail=${image.id}` : '/ai-thumbnails/generate'}`;
  const raw = image.shareUrl?.trim();
  if (!raw) return fallback;
  try {
    const { hostname, pathname, search, hash } = new URL(raw);
    const file = /\.(png|jpe?g|webp|gif)(\?|$)/i.test(pathname) || hostname.includes('storjshare.io');
    return file ? fallback : `${origin}${pathname}${search}${hash}`;
  } catch {
    if (raw.startsWith('/')) return `${origin}${raw}`;
    return /^[a-zA-Z0-9_-]+$/.test(raw) ? `${origin}/t/${raw}` : fallback;
  }
}

export type Network = 'X' | 'Facebook' | 'LinkedIn' | 'WhatsApp' | 'email';

/** Where each network takes a link to post. */
export function networkLink(network: Network, url: string): string {
  const link = encodeURIComponent(url);
  const text = encodeURIComponent(library.share.text);
  const both = encodeURIComponent(`${library.share.text} ${url}`);
  return {
    X: `https://twitter.com/intent/tweet?text=${text}&url=${link}`,
    Facebook: `https://www.facebook.com/sharer/sharer.php?u=${link}&quote=${text}`,
    LinkedIn: `https://www.linkedin.com/sharing/share-offsite/?url=${link}&title=${encodeURIComponent(library.share.linkedInTitle)}&summary=${text}`,
    WhatsApp: `https://wa.me/?text=${both}`,
    email: `mailto:?subject=${encodeURIComponent(library.share.emailSubject)}&body=${both}`,
  }[network];
}
