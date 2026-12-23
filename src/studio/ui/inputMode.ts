/**
 * How the person is working right now: with keys, or by pointing. What a key opens appears at
 * once (studio.css and useIndicator read `data-keys`): someone who works with keys does it all
 * day, and a movement would only make them wait.
 */
const MODIFIERS = ['Shift', 'Control', 'Alt', 'Meta'];

export const usingKeys = () => document.documentElement.hasAttribute('data-keys');

export const prefersStill = () => usingKeys() || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

export function watchInputMode(): () => void {
  const root = document.documentElement;
  const onKey = (event: KeyboardEvent) => { if (!MODIFIERS.includes(event.key)) root.setAttribute('data-keys', ''); };
  const onPointer = () => root.removeAttribute('data-keys');
  // A click without a pointer comes from a key, or from a screen reader.
  const onClick = (event: MouseEvent) => { if (event.isTrusted && event.detail === 0) root.setAttribute('data-keys', ''); };
  // First in line, so it is known before anything opens.
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('pointerdown', onPointer, true);
  window.addEventListener('click', onClick, true);
  return () => {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('pointerdown', onPointer, true);
    window.removeEventListener('click', onClick, true);
    onPointer();
  };
}
