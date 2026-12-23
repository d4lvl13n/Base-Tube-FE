import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { KEPT, readYouTubeReturn, type YouTubeReturn } from './address';

/**
 * Outside React on purpose: the whole app is built again once the account is known, a moment
 * after the return from Google, and a page alone would lose the answer it just took out of
 * the address. A reload empties it, so the answer is never shown twice.
 */
let held: YouTubeReturn | null = null;
const HOLDS = { ...KEPT, youtube: true } as const;
const holdsAnswer = (state: unknown) => Boolean(state && typeof state === 'object' && (state as { youtube?: boolean }).youtube);

/** What YouTube answered, for this visit only. */
export function useYouTubeReturn() {
  const location = useLocation();
  const navigate = useNavigate();
  const [answer, setAnswer] = useState(() => readYouTubeReturn(location.search) ?? (holdsAnswer(location.state) ? held : null));

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!params.has('ytLinked') && !params.has('ytError')) return;
    held = readYouTubeReturn(location.search);
    params.delete('ytLinked');
    params.delete('ytError');
    navigate({ search: params.toString() }, { replace: true, state: HOLDS });
    // Once per visit: the answer is held from here on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { answer, dismiss: () => { held = null; setAnswer(null); } };
}
