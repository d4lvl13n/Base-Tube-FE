import { useEffect } from 'react';
import { shell } from './copy/shell';

/**
 * The names given to the browser tab, the one on screen last. Two pages overlap for a moment while
 * the next one loads: each takes back its own name only, in whatever order they leave.
 */
const names: Array<{ title: string }> = [];
let website = '';

const show = () => { document.title = names[names.length - 1]?.title ?? website; };

/** The browser tab says which page this is and of what, and gives the site's title back when that is left. */
export function usePageTitle(page: string | undefined, product: string = shell.product) {
  useEffect(() => {
    if (!page) return;
    if (!names.length) website = document.title;
    const name = { title: shell.documentTitle(page, product) };
    names.push(name);
    show();
    return () => { names.splice(names.indexOf(name), 1); show(); };
  }, [page, product]);
}
