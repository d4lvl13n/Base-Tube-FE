import { useEffect } from 'react';
import { shell } from './copy/shell';

/** The browser tab says which Studio page this is, and gives the site's title back when the Studio is left. */
export function usePageTitle(page: string | undefined) {
  useEffect(() => {
    if (!page) return;
    const before = document.title;
    const title = shell.documentTitle(page);
    document.title = title;
    return () => { if (document.title === title) document.title = before; };
  }, [page]);
}
