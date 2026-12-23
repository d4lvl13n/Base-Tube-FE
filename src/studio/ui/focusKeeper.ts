import { useEffect } from 'react';
import { usingKeys, watchInputMode } from './inputMode';

/*
 * When the button that has the focus goes away (a card is hidden, a notice dismissed, a list
 * finished), the browser forgets where the person was, and the next Tab starts from the top.
 * This keeps the place for people who work with keys: the focus goes to what now stands there,
 * or back to what opened the panel that closed. A screen that knows better moves the focus
 * itself, and this does nothing.
 */
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';
/** Longer than a panel needs to close and give the focus back. */
const WAIT = 60;
/** A button that is only off for a moment gets the focus back. */
const OFF_WAIT = 600;
const KEPT = 8;

interface Place { element: HTMLElement; scope: HTMLElement; before: HTMLElement[] }

const isOff = (element: HTMLElement) => (element as HTMLButtonElement).disabled === true;
const isShown = (element: HTMLElement) => (element.checkVisibility ? element.checkVisibility() : true) && !element.closest('[aria-hidden="true"], [inert]');
const usable = (element: HTMLElement) => element.isConnected && !isOff(element) && isShown(element);
/** The part of the page an element belongs to. */
const scopeOf = (element: HTMLElement) => element.closest<HTMLElement>('[role="dialog"], [role="menu"], main') ?? element.closest<HTMLElement>('nav, aside, header') ?? document.body;
const inside = (scope: HTMLElement) => Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((element) => element.tabIndex >= 0);

/** What stands now where `place` was: the control after the nearest one that is still there. */
function successor({ scope, before }: Place): HTMLElement | null {
  if (!scope.isConnected) return null;
  const now = inside(scope).filter((element) => usable(element));
  const anchor = before.find((element) => now.includes(element));
  return now[anchor ? now.indexOf(anchor) + 1 : 0] ?? anchor ?? null;
}

export function keepFocus(): () => void {
  let places: Place[] = [];
  let timer = 0;

  const restore = () => {
    timer = 0;
    if (!usingKeys() || document.activeElement !== document.body) return;
    for (let index = places.length - 1; index >= 0; index -= 1) {
      const place = places[index];
      const target = usable(place.element) ? place.element : successor(place);
      if (target) { target.focus(); return; }
    }
  };
  const onFocus = ({ target }: FocusEvent) => {
    if (!(target instanceof HTMLElement)) return;
    window.clearTimeout(timer);
    timer = 0;
    const scope = scopeOf(target);
    const all = inside(scope);
    const before = all.filter((element) => element !== target && Boolean(element.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)).reverse();
    // One place per part of the page: the way back when a panel closes.
    places = [...places.filter((place) => place.scope !== scope && place.scope.isConnected), { element: target, scope, before }].slice(-KEPT);
  };
  // Leaving on purpose (a click on the empty page) is not losing the place.
  const onLeave = ({ target, relatedTarget }: FocusEvent) => {
    if (relatedTarget) return;
    window.setTimeout(() => {
      const element = target as HTMLElement;
      if (document.activeElement === document.body && document.hasFocus() && element.isConnected && !isOff(element)) places = [];
    });
  };
  const observer = new MutationObserver(() => {
    if (timer || !places.length || document.activeElement !== document.body) return;
    const { element } = places[places.length - 1];
    if (element.isConnected && !isOff(element)) return;
    timer = window.setTimeout(restore, element.isConnected ? OFF_WAIT : WAIT);
  });

  document.addEventListener('focusin', onFocus);
  document.addEventListener('focusout', onLeave);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('focusin', onFocus);
    document.removeEventListener('focusout', onLeave);
    observer.disconnect();
  };
}

/** The page changed under the person: its title gets the focus, unless they moved on. */
export function focusTitle() {
  if (document.activeElement && document.activeElement !== document.body) return;
  const title = document.querySelector<HTMLElement>('#studio-main h1');
  title?.setAttribute('tabindex', '-1');
  title?.focus({ preventScroll: true });
}

/** Once per frame: the Studio's, or the sign-in pages'. */
export function useKeyboardCare() {
  useEffect(() => {
    const stops = [watchInputMode(), keepFocus()];
    return () => stops.forEach((stop) => stop());
  }, []);
}
