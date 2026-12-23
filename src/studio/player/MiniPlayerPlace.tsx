import React, { lazy, Suspense } from 'react';
import { useMiniPlayer } from './miniPlayerStore';

const MiniPlayer = lazy(() => import('./MiniPlayer'));

/** Above every page: the mini player's code is only loaded once there is something to play. */
export default function MiniPlayerPlace() {
  return useMiniPlayer() ? <Suspense fallback={null}><MiniPlayer /></Suspense> : null;
}
