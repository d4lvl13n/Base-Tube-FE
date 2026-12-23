import React from 'react';
import { shell } from '../copy/shell';

/** A page's code is on its way. Nothing is drawn: the page has its own placeholder, and two in a row flicker. */
export default function PageLoading() {
  return <span role="status" className="sr-only">{shell.loadingPage}</span>;
}
