import React from 'react';
import { studioLanguages } from '../../utils/studioLabels';
import type { StudioProject } from '../../types/thumbnailStudio';
import { batch as text } from '../copy/compose';
import { ButtonLink, Disclosure } from '../ui';

/** What the thumbnails of a video are made from, to read before paying. */
export function BatchDetails({ project }: { project: StudioProject }) {
  const { brief, profileSnapshot } = project.currentRevision;
  const { facts, rule } = text;
  const rules = (['faces', 'logos', 'prices'] as const).filter((name) => brief.rules[name] === 'forbid').map((name) => rule.forbid[name]);
  const lines: Array<[string, string]> = [
    [facts.title, brief.videoTitle],
    [facts.summary, brief.summary],
    [facts.hook, brief.creatorHook],
    [facts.direction, brief.visualDirection],
    [facts.text, brief.text.mode === 'exact' ? brief.text.value : text.textModes[brief.text.mode]],
    [facts.format, text.formats[brief.outputFormat]],
    [facts.language, studioLanguages.find(([code]) => code === brief.language)?.[1] ?? brief.language],
    [facts.style, profileSnapshot?.name ?? text.noStyle],
    [facts.rules, [...rules, ...brief.rules.additional].join('\n')],
  ];
  return (
    <Disclosure summary={text.details} className="mt-3 border-b-0" value={brief.visualDirection || brief.summary || brief.creatorHook}>
      <dl className="grid gap-x-8 gap-y-3 pl-6 text-ui-sm sm:grid-cols-2">
        {lines.filter(([, value]) => value.trim()).map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-st-fg-3">{label}</dt>
            <dd className="mt-0.5 whitespace-pre-line break-words text-st-fg">{value}</dd>
          </div>
        ))}
      </dl>
      <ButtonLink size="sm" className="ml-6 mt-4" to={`/ai-thumbnails/projects/${project.id}`}>{text.edit}</ButtonLink>
    </Disclosure>
  );
}
