import { useEffect } from 'react';
import { shell } from './copy/shell';

/** The browser tab says which page this is and of what, and gives the site's title back when that is left. */
export function usePageTitle(page: string | undefined, product: string = shell.product) {
  useEffect(() => {
    if (!page) return;
    const before = document.title;
    const title = shell.documentTitle(page, product);
    document.title = title;
    return () => { if (document.title === title) document.title = before; };
  }, [page, product]);
}
