import React, { useState } from 'react';
import { cn } from '../../lib/utils';

export interface LinePoint {
  key: string;
  /** "Dec 22". */
  label: string;
  /** What stands under the axis, when the label is too long for it. */
  tick?: string;
  value: number;
}

export interface LineChartProps {
  /** What the line shows, read aloud: "Views per day". */
  name: string;
  /** The heading of the first column when the chart is read as a table: "Day". */
  keyName: string;
  points: readonly LinePoint[];
  /** A value in words, next to its point: "12 views". */
  describe: (value: number) => string;
  className?: string;
}

/** Whole, round steps from 0 to at least `max`, five lines at most. */
export function countTicks(max: number): number[] {
  if (!(max > 0)) return [0];
  const rough = max / 4;
  const size = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((unit) => unit * size).find((unit) => unit >= rough) ?? rough);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
}

/** Above this, the points touch: smaller marks, then none but the one that is read. */
const CLOSE = 16;
const TOUCHING = 62;
const areLong = (names: string[]) => Math.max(...names.map((name) => name.length)) > 6;
/** The step between two names under the axis, so that they never touch: eight short ones, or five long ones. */
const labelStep = (names: string[]) => Math.max(1, Math.ceil(names.length / (areLong(names) ? 5 : 8)));

const place = (percent: number) => (percent < 25 ? 'translate-x-0' : percent > 75 ? '-translate-x-full' : '-translate-x-1/2');

/**
 * One series over time: straight lines, a square on every point, one axis that starts at 0.
 * A value shows under the pointer, a finger, or with the arrow keys; a screen reader gets a table.
 */
export function LineChart({ name, keyName, points, describe, className }: LineChartProps) {
  const [at, setAt] = useState<number | null>(null);
  const last = points.length - 1;
  const ticks = countTicks(Math.max(0, ...points.map((point) => point.value)));
  const top = ticks[ticks.length - 1] || 1;
  const x = (index: number) => (last > 0 ? (index / last) * 100 : 50);
  const y = (value: number) => 100 - (value / top) * 100;
  const shown = at === null ? undefined : points[at];

  const follow = (event: React.PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    if (width) setAt(Math.max(0, Math.min(last, Math.round(((event.clientX - left) / width) * last))));
  };
  const step = (event: React.KeyboardEvent) => {
    const from = at ?? last;
    const next = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setAt(Math.max(0, Math.min(last, next)));
  };

  if (!points.length) return null;
  const names = points.map((point) => point.tick ?? point.label);
  const every = labelStep(names);
  // A long name at an end is pulled inside; a short one stays centered, or it would touch its neighbor.
  const pulled = last > 0 && areLong(names);
  return (
    <div className={cn('flex h-60 gap-3 pr-1', className)}>
      <div aria-hidden="true" className="relative mb-7 mt-2 text-right text-ui-xs tabular-nums text-st-fg-3">
        <span className="invisible">{top.toLocaleString('en-US')}</span>
        {ticks.map((tick) => <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(tick)}%` }}>{tick.toLocaleString('en-US')}</span>)}
      </div>
      <div
        role="group"
        tabIndex={0}
        aria-label={name}
        className="relative mb-7 mt-2 min-w-0 flex-1 cursor-default touch-pan-y rounded-sm"
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={() => setAt(null)}
        onKeyDown={step}
        onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setAt(last); }}
        onBlur={() => setAt(null)}
      >
        <div aria-hidden="true">
          {ticks.map((tick) => <span key={tick} className="absolute inset-x-0 h-px bg-st-line" style={{ top: `${y(tick)}%` }} />)}
          {at !== null && <span className="absolute inset-y-0 w-px bg-st-line-strong" style={{ left: `${x(at)}%` }} />}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible text-st-fg">
            <polyline points={points.map((point, index) => `${x(index)},${y(point.value)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="miter" vectorEffect="non-scaling-stroke" />
          </svg>
          {points.map((point, index) => (points.length <= TOUCHING || index === at) && (
            <span
              key={point.key}
              className={cn('absolute -translate-x-1/2 -translate-y-1/2 bg-st-fg', points.length > CLOSE ? 'size-1' : 'size-[7px] ring-2 ring-st-raised', index === at && 'size-[11px]')}
              style={{ left: `${x(index)}%`, top: `${y(point.value)}%` }}
            />
          ))}
          {points.map((point, index) => (last - index) % every === 0 && (
            <span
              key={point.key}
              className={cn(
                'absolute top-full mt-2.5 whitespace-nowrap text-ui-xs tabular-nums text-st-fg-3',
                pulled && index === 0 ? 'translate-x-0' : pulled && index === last ? '-translate-x-full' : '-translate-x-1/2',
                // Half of them where they would touch, counted from the latest.
                (last - index) % (every * 2) !== 0 && 'max-sm:hidden',
              )}
              style={{ left: `${x(index)}%` }}
            >
              {point.tick ?? point.label}
            </span>
          ))}
          {shown && at !== null && (
            <span className={cn('pointer-events-none absolute -top-2 z-10 flex gap-3 whitespace-nowrap rounded-lg bg-st-overlay px-2.5 py-1.5 text-ui-xs shadow-st-float', place(x(at)))} style={{ left: `${x(at)}%` }}>
              <span className="text-st-fg-2">{shown.label}</span>
              <span className="font-medium tabular-nums text-st-fg">{describe(shown.value)}</span>
            </span>
          )}
        </div>
        {/* A table never shrinks below its words: hidden on its own, it would let the page slide sideways. */}
        <div className="sr-only">
          <table>
            <caption>{name}</caption>
            <thead><tr><th scope="col">{keyName}</th><th scope="col">{name}</th></tr></thead>
            <tbody>{points.map((point) => <tr key={point.key}><th scope="row">{point.label}</th><td>{describe(point.value)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
      <span role="status" className="sr-only">{shown ? `${shown.label}, ${describe(shown.value)}` : null}</span>
    </div>
  );
}
