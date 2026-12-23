import React, { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { settings } from '../copy/settings';
import { cn, LinkTabs } from '../ui';
import { SETTINGS_PATH, SETTINGS_SECTIONS, settingsPath, type SettingsSectionId } from './sections';

export interface SettingsNavProps {
  current: SettingsSectionId;
  /** The address names no section: the first one is shown at the bare address. */
  bare: boolean;
}

const items = (bare: boolean) =>
  SETTINGS_SECTIONS.map(({ id, label }, index) => ({ id, label, to: bare && index === 0 ? SETTINGS_PATH : settingsPath(id) }));

/** The sections as a quiet list beside the page. */
export function SettingsList({ current, bare }: SettingsNavProps) {
  return (
    <nav aria-label={settings.title} className="sticky top-8 self-start">
      <ul className="-ml-2.5 space-y-0.5">
        {items(bare).map(({ id, label, to }) => (
          <li key={id}>
            <Link
              to={to}
              aria-current={id === current ? 'page' : undefined}
              className={cn(
                'flex h-8 items-center rounded-lg px-2.5 text-ui-sm font-medium transition-colors duration-150',
                id === current ? 'bg-st-fill-hover text-st-fg' : 'text-st-fg-2 hover:bg-st-fill hover:text-st-fg',
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The same sections as tabs, where there is no room beside the page. The current one is brought into view. */
export function SettingsTabs({ current, bare }: SettingsNavProps) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tabs = box.current?.querySelector<HTMLElement>('nav');
    const active = tabs?.querySelector<HTMLElement>('[data-active="true"]');
    if (tabs && active) tabs.scrollLeft = active.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2;
  }, [current]);
  return <div ref={box} className="min-w-0"><LinkTabs label={settings.title} items={items(bare)} /></div>;
}
