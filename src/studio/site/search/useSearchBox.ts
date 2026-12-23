import { useEffect, useId, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SUGGEST_MIN_CHARS, useSearchSuggest } from '../../../hooks/useSearchSuggest';

/** A line under the search: a title runs a search, a channel opens its page. */
export type Suggestion =
  | { kind: 'title'; key: string; label: string }
  | { kind: 'channel'; key: string; label: string; handle: string | null; id: number };

export const searchAddress = (query: string) => `/search?${new URLSearchParams({ query })}`;

/**
 * The search of the site: what is typed, what exists that looks like it, and the keyboard
 * (arrows, Enter). The field keeps the focus: the list is only pointed at.
 * `onLeave` runs when a choice changes the page.
 */
export function useSearchBox({ onLeave }: { onLeave?: () => void } = {}) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const searched = pathname === '/search' ? new URLSearchParams(search).get('query') ?? '' : '';
  const [value, setValue] = useState(searched);
  const [focused, setFocused] = useState(false);
  const [closed, setClosed] = useState(true);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const { suggestions } = useSearchSuggest(value, { enabled: focused });

  // On the results page the field shows what was searched, to correct it rather than type it again.
  useEffect(() => { if (pathname === '/search') setValue(searched); }, [pathname, searched]);

  const options = useMemo<Suggestion[]>(() => [
    ...suggestions.titles.map((label) => ({ kind: 'title' as const, key: `title-${label}`, label })),
    ...suggestions.channels.map(({ id, name, handle }) => ({ kind: 'channel' as const, key: `channel-${id}`, label: name, handle, id })),
  ], [suggestions]);
  useEffect(() => setActive(-1), [options]);

  const open = focused && !closed && value.trim().length >= SUGGEST_MIN_CHARS && options.length > 0;

  const leave = (to: string) => {
    setClosed(true);
    setActive(-1);
    navigate(to);
    onLeave?.();
  };
  const run = (query: string) => { if (query.trim()) leave(searchAddress(query.trim())); };
  const choose = (option: Suggestion) => {
    // A channel without a handle is still found by its number.
    if (option.kind === 'channel') return leave(`/channel/${option.handle ?? option.id}`);
    setValue(option.label);
    run(option.label);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (open && active >= 0) choose(options[active]);
      else { run(value); event.currentTarget.blur(); }
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && options.length > 0) {
      event.preventDefault();
      setClosed(false);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((at) => (at < 0 ? (step === 1 ? 0 : options.length - 1) : (at + step + options.length) % options.length));
    }
  };

  const optionId = (index: number) => `${listId}-${index}`;
  return {
    value,
    open,
    options,
    active,
    setActive,
    choose,
    listId,
    optionId,
    field: {
      value,
      onValueChange: (next: string) => { setValue(next); setClosed(false); },
      onFocus: () => setFocused(true),
      onBlur: () => { setFocused(false); setClosed(true); },
      onKeyDown,
      role: 'combobox',
      autoComplete: 'off',
      'aria-expanded': open,
      'aria-controls': open ? listId : undefined,
      'aria-autocomplete': 'list' as const,
      'aria-activedescendant': open && active >= 0 ? optionId(active) : undefined,
    },
  };
}

export type SearchBox = ReturnType<typeof useSearchBox>;
