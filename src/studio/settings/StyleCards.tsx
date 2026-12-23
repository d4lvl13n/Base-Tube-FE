import React from 'react';
import { Lock, Plus } from 'lucide-react';
import type { StudioProfile } from '../../types/thumbnailStudio';
import { useSubscriptionPlans } from '../../hooks/useSubscription';
import { channelStyles as text, styleLimit } from '../copy/settings';
import { Badge, ButtonLink, cn, Skeleton } from '../ui';
import { styleLimitMessage, type StyleLimitDetails } from './planLimit';
import { boardShape, StyleBoard } from './StyleBoard';

const grid = 'grid gap-x-4 gap-y-6 sm:grid-cols-2';
const caption = 'mt-2.5 flex min-h-5 items-center gap-2 text-ui';

export interface StyleCardsProps {
  styles: StudioProfile[];
  /** A new one was asked for and the plan has no room: said in its place, so nothing moves. */
  refusal?: StyleLimitDetails | null;
  onOpen: (style: StudioProfile) => void;
  onCreate: () => void;
}

/** Every channel style as its board of images, and the place of the next one. */
export function StyleCards({ styles, refusal, onOpen, onCreate }: StyleCardsProps) {
  const plans = useSubscriptionPlans(Boolean(refusal));
  return (
    <ul aria-label={text.list} className={grid}>
      {styles.map((style) => (
        <li key={style.id} className="min-w-0">
          {style.readOnly ? (
            <>
              <StyleBoard style={style} className="opacity-50" />
              <p className={caption}>
                <span className="truncate font-medium text-st-fg-2">{style.name}</span>
                <Badge><Lock aria-hidden="true" />{text.readOnly}</Badge>
              </p>
            </>
          ) : (
            <button type="button" data-style-id={style.id} onClick={() => onOpen(style)} className="group block w-full rounded-xl text-left focus-visible:outline-offset-4">
              <StyleBoard style={style} className="transition-[filter] duration-150 group-hover:brightness-110" />
              <span className={caption}>
                <span className="truncate font-medium text-st-fg">{style.name}</span>
                {style.isDefault && styles.length > 1 && <span className="shrink-0 text-ui-sm text-st-fg-3">{text.isDefault}</span>}
              </span>
            </button>
          )}
        </li>
      ))}
      <li className="min-w-0">
        {refusal ? (
          <>
            <div role="alert" className={cn('flex flex-col items-center justify-center gap-3 bg-st-warning/10 px-6 text-center text-ui-sm text-st-fg [text-wrap:balance]', boardShape)}>
              {styleLimitMessage(refusal, plans.data)}
              <ButtonLink size="sm" to="/ai-thumbnails/pricing">{styleLimit.plans}</ButtonLink>
            </div>
            <p className={cn(caption, 'font-medium text-st-fg-2')}>{text.create}</p>
          </>
        ) : (
          <button type="button" data-style-id="new" onClick={onCreate} className="group block w-full rounded-xl text-left focus-visible:outline-offset-4">
            <span className={cn('grid place-items-center bg-st-fill text-st-fg-2 transition-colors duration-150 group-hover:bg-st-fill-hover group-hover:text-st-fg', boardShape)}>
              <Plus aria-hidden="true" className="size-5" />
            </span>
            <span className={cn(caption, 'font-medium text-st-fg')}>{text.create}</span>
          </button>
        )}
      </li>
    </ul>
  );
}

export const StyleCardsLoading = () => (
  <div role="status" aria-label={text.loading} className={grid}>
    {[0, 1].map((index) => (
      <div key={index}>
        <Skeleton className={boardShape} />
        <span className={caption}><Skeleton className="h-3.5 w-28" /></span>
      </div>
    ))}
  </div>
);
