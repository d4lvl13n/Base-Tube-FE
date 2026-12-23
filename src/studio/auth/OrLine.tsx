import React from 'react';
import { auth } from '../copy/auth';

/** Between two ways in. */
export const OrLine = () => (
  <div className="flex items-center gap-3 text-ui-xs text-st-fg-3">
    <span aria-hidden="true" className="h-px flex-1 bg-st-line" />{auth.or}<span aria-hidden="true" className="h-px flex-1 bg-st-line" />
  </div>
);
