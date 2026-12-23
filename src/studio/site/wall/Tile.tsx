import React from 'react';
import { Link } from 'react-router-dom';
import { cn, Thumb } from '../../ui';
import { cardLink } from '../VideoCard';

/** The lines of a wall: pictures side by side, from edge to edge of the page. */
export const wallLines = 'grid gap-1 sm:gap-1.5 sm:p-1.5';
/** Inside a sheet, which has margins of its own. */
export const wallInset = 'sm:p-0 [&>*]:rounded-lg';

export interface TileProps {
  to: string;
  title: React.ReactNode;
  image?: string | null;
  fallback?: React.ReactNode;
  large?: boolean;
  eager?: boolean;
  className?: string;
  /** Under the title. */
  children?: React.ReactNode;
}

/** A picture of the wall, with its words on it. All of it opens the same page. */
export function Tile({ to, title, image, fallback, large = false, eager, className, children }: TileProps) {
  return (
    <article className={cn('group relative isolate min-w-0 overflow-hidden bg-st-well sm:rounded-lg', className)}>
      <Thumb src={image} alt="" eager={eager} fallback={fallback} className="absolute inset-0 aspect-auto size-full rounded-[inherit]" />
      <TileShade large={large} />
      <div className={cn('absolute inset-x-0 bottom-0 p-3.5', large && 'lg:p-5')}>
        <h2 className={cn('line-clamp-2 font-medium text-st-fg', large ? 'text-title font-semibold sm:text-heading lg:text-display' : 'text-title sm:text-ui')}>
          <Link to={to} className={cardLink}>{title}</Link>
        </h2>
        {children}
      </div>
    </article>
  );
}

/** Dark under the words. Pointed at, the picture lights up, or goes darker where more words come (`reads`). */
export const TileShade = ({ large = false, reads = false }: { large?: boolean; reads?: boolean }) => (
  <>
    <span aria-hidden="true" className={cn('pointer-events-none absolute inset-x-0 bottom-0', large ? 'st-shade h-3/5' : 'st-shade-tile h-3/4')} />
    <span aria-hidden="true" className={cn('pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100', reads ? 'bg-black/40' : 'bg-st-fill-active')} />
  </>
);
