import React, { useCallback, useEffect, useRef } from 'react';
import { W } from './geometry';

export interface Drag {
  /** The pointer now, in pixels of the 1280 × 720 thumbnail. */
  x: number;
  y: number;
  /** How far it went since it was pressed. */
  dx: number;
  dy: number;
  /** One name per gesture: all of it is one step back. */
  tag: string;
}
interface Handlers { move: (drag: Drag) => void; end?: (drag: Drag) => void }

let gestures = 0;

/** Dragging on the canvas, in the thumbnail's own pixels. A press that barely moves stays a click. */
export function useCanvasDrag(stage: React.RefObject<HTMLElement>) {
  const stop = useRef<(() => void) | null>(null);
  const dragged = useRef(false);
  useEffect(() => () => stop.current?.(), []);

  const begin = useCallback((event: React.PointerEvent<HTMLElement>, { move, end }: Handlers) => {
    if (event.button !== 0 || !event.isPrimary || !stage.current) return;
    const area = stage.current.getBoundingClientRect();
    if (!area.width) return;
    const ratio = W / area.width;
    const from = { x: event.clientX, y: event.clientY };
    const tag = `drag:${++gestures}`;
    const node = event.currentTarget;
    const { pointerId } = event;
    dragged.current = false;
    node.setPointerCapture?.(pointerId);
    const read = (at: PointerEvent): Drag => ({
      x: (at.clientX - area.left) * ratio, y: (at.clientY - area.top) * ratio,
      dx: (at.clientX - from.x) * ratio, dy: (at.clientY - from.y) * ratio, tag,
    });
    const onMove = (at: PointerEvent) => {
      if (at.pointerId !== pointerId) return;
      if (!dragged.current && Math.hypot(at.clientX - from.x, at.clientY - from.y) < 4) return;
      dragged.current = true;
      move(read(at));
    };
    const finish = (at?: PointerEvent) => {
      if (at && at.pointerId !== pointerId) return;
      stop.current?.();
      if (dragged.current && at) end?.(read(at));
    };
    node.addEventListener('pointermove', onMove);
    node.addEventListener('pointerup', finish);
    node.addEventListener('pointercancel', finish);
    stop.current = () => {
      node.removeEventListener('pointermove', onMove);
      node.removeEventListener('pointerup', finish);
      node.removeEventListener('pointercancel', finish);
      stop.current = null;
    };
  }, [stage]);

  /** The click the browser sends after a drag is not a click. */
  const wasDrag = useCallback(() => {
    const was = dragged.current;
    dragged.current = false;
    return was;
  }, []);
  return { begin, wasDrag };
}

/** Arrow keys as a direction, ten times further with Shift. */
export function arrow(event: React.KeyboardEvent): { x: number; y: number } | null {
  const step = event.shiftKey ? 10 : 1;
  switch (event.key) {
    case 'ArrowLeft': return { x: -step, y: 0 };
    case 'ArrowRight': return { x: step, y: 0 };
    case 'ArrowUp': return { x: 0, y: -step };
    case 'ArrowDown': return { x: 0, y: step };
    default: return null;
  }
}
/** + and - as 1 and -1. */
export const plusMinus = (event: React.KeyboardEvent) => (event.metaKey || event.ctrlKey ? 0 : event.key === '+' || event.key === '=' ? 1 : event.key === '-' || event.key === '_' ? -1 : 0);
export const isDelete = (event: React.KeyboardEvent) => event.key === 'Delete' || event.key === 'Backspace';
