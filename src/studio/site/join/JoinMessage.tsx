import React from 'react';
import '@fontsource-variable/geist/index.css';
import '../../ui/studio.css';

/** One thing said on the way in, alone on the page. */
export const JoinMessage = ({ children }: { children: React.ReactNode }) => (
  <main className="studio grid min-h-dvh place-items-center bg-st-shell px-5">{children}</main>
);
