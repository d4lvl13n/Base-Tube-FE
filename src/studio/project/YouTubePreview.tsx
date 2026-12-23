import React, { useState } from 'react';
import { templateImageUrl, useStudioTemplates, variedTemplates } from '../brief/templates';
import { thumbnailMediaUrl } from '../../utils/thumbnailMediaUrl';
import { project as text } from '../copy/project';
import { cn, Segmented, Switch } from '../ui';
import { useViewport } from '../useViewport';
import { ShortsPlayer, ShortsRow } from './ShortsPreview';
import { useWorkspace } from './useWorkspace';
import { shapeOf } from './versions';

const PLACES = ['home', 'watch', 'phone'] as const;
type Place = typeof PLACES[number];
/** A Short is never shown in the frame of a video. */
const SHORT_PLACES = ['player', 'row'] as const;
type ShortPlace = typeof SHORT_PLACES[number];

/** YouTube's own colors and sizes, measured on youtube.com: they are the point here, not the Studio's. */
const THEMES = {
  dark: { page: '#0f0f0f', title: '#f1f1f1', meta: 'rgb(248 248 250 / 0.7)', blank: 'rgb(255 255 255 / 0.1)' }, // design-check: allow YouTube's colors
  light: { page: '#ffffff', title: '#0f0f0f', meta: 'rgb(9 9 10 / 0.7)', blank: 'rgb(0 0 0 / 0.08)' }, // design-check: allow YouTube's colors
};
type Theme = keyof typeof THEMES;

/** The thumbnail at the size viewers meet it. `title`: the one tested with this image, else the title of the video. */
export function YouTubePreview({ title: own }: { title?: string | null }) {
  const { current, title: videoTitle, channel: channelName, history } = useWorkspace();
  const title = own?.trim() || videoTitle;
  const channel = channelName || text.youtube.channel;
  const phone = useViewport() === 'phone';
  const [place, setPlace] = useState<Place>(phone ? 'phone' : 'home');
  const [shortPlace, setShortPlace] = useState<ShortPlace>('player');
  const [covered, setCovered] = useState(false);
  const [theme, setTheme] = useState<Theme>('dark');
  // Examples of our own library stand around it. Grey boxes while they load, and without them.
  const short = current ? shapeOf(current) === 'portrait' : false;
  const library = useStudioTemplates(!short).data;
  const others = library ? variedTemplates(library.templates, 3) : [];
  if (!current) return null;
  const src = thumbnailMediaUrl(history.image(current).src ?? '');
  // The player is always dark.
  const inPlayer = short && shortPlace === 'player';
  const mine = <Card place={place} theme={theme} mine src={src} title={title} channel={channel} />;
  const other = (key: number) => {
    const template = others[key - 1];
    if (!template) return <Card key={key} place={place} theme={theme} />;
    const said = template.title ?? template.caption.slice(template.caption.indexOf(': ') + 1).trim();
    return <Card key={key} place={place} theme={theme} src={templateImageUrl(template, 640)} title={said.charAt(0).toUpperCase() + said.slice(1)} channel={library?.pages.find((page) => page.slug === template.page)?.name} />;
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {short
          ? <Segmented label={text.youtube.place} size="sm" value={shortPlace} onChange={setShortPlace} options={SHORT_PLACES.map((value) => ({ value, label: text.youtube.shortPlaces[value] }))} />
          : <Segmented label={text.youtube.place} size="sm" value={place} onChange={setPlace} options={PLACES.map((value) => ({ value, label: text.youtube.places[value] }))} />}
        {inPlayer ? <Switch label={text.youtube.covered} checked={covered} onChange={setCovered} className="min-h-8 gap-2.5 px-2" /> : <Segmented label={text.youtube.theme} size="sm" value={theme} onChange={setTheme} options={(['dark', 'light'] as const).map((value) => ({ value, label: text.youtube[value] }))} />}
      </div>
      <section aria-label={text.youtube.title} tabIndex={0} className="flex min-h-0 flex-1 justify-center overflow-auto rounded-xl p-4 sm:p-6" style={{ background: THEMES[inPlayer ? 'dark' : theme].page, fontFamily: 'Roboto, Arial, sans-serif' }}>
        {short && (inPlayer ? <ShortsPlayer src={src} title={title} channel={channel} covered={covered} /> : <ShortsRow src={src} title={title} colors={THEMES[theme]} />)}
        {!short && place === 'home' && <div className="m-auto grid w-full max-w-[46rem] gap-x-4 gap-y-8 sm:grid-cols-2">{mine}{(phone ? [1] : [1, 2, 3]).map(other)}</div>}
        {!short && place === 'watch' && <div className="m-auto flex w-full max-w-[26rem] flex-col gap-2">{other(1)}{mine}{[2, 3].map(other)}</div>}
        {!short && place === 'phone' && <div className="m-auto flex w-full max-w-[390px] flex-col gap-4">{mine}{other(1)}</div>}
      </section>
    </div>
  );
}

const TITLE: Record<Place, string> = {
  home: 'line-clamp-2 text-[16px] font-medium leading-[22px]',
  watch: 'line-clamp-3 text-[14px] font-medium leading-[20px]',
  phone: 'line-clamp-2 text-[14px] leading-[1.25]',
};
const FRAME: Record<Place, string> = { home: 'rounded-xl', watch: 'w-[168px] shrink-0 rounded-lg sm:w-[200px]', phone: '' };

/** One video. Only the creator's own is read aloud; the others are the scenery. */
function Card({ place, theme, mine = false, src, title, channel }: { place: Place; theme: Theme; mine?: boolean; src?: string; title?: string; channel?: string }) {
  const colors = THEMES[theme];
  const line = (width: string) => <span className="block h-3.5 rounded" style={{ width, background: colors.blank }} />;
  return (
    <div aria-hidden={mine ? undefined : true} className={cn('min-w-0', place === 'watch' && 'flex gap-2')}>
      <div className={cn('relative aspect-video overflow-hidden', FRAME[place])} style={{ background: colors.blank }}>
        {src && title && <img src={src} alt={mine ? text.youtube.thumbnail(title) : ''} className="size-full object-cover" />}
        {src && <span className="absolute bottom-1 right-1 rounded px-1 py-px text-[12px] font-medium leading-[18px] text-white" style={{ background: 'rgb(0 0 0 / 0.6)' }}>{text.youtube.duration}</span>}
      </div>
      <div className={cn('flex min-w-0 flex-1 gap-3', place !== 'watch' && 'pt-3', place === 'phone' && 'px-3')}>
        {place !== 'watch' && <span className="size-9 shrink-0 rounded-full" style={{ background: colors.blank }} />}
        <div className="min-w-0 flex-1">
          {title
            ? <><p className={TITLE[place]} style={{ color: colors.title }}>{title}</p><p className={cn('mt-1 truncate', place === 'home' ? 'text-[14px] leading-[20px]' : 'text-[12px] leading-[18px]')} style={{ color: colors.meta }}>{channel}</p></>
            : <div className="space-y-2 pt-1">{line('90%')}{line('60%')}</div>}
        </div>
      </div>
    </div>
  );
}
