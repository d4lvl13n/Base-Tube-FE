import React from 'react';
import { hubBusiness } from '../../copy/hubBusiness';
import type { Funnel } from '../../../types/creatorBusiness';
import { BarList, Panel } from '../../ui';
import { formatCount, funnelView } from './businessFormat';
import { formatDay } from './businessPeriod';

const words = hubBusiness.visits;

/** Since when visits are counted. Said only when it leaves a hole in the numbers: a missing visit is not 0 visits. */
export function visitsGap({ visitCountingSince, visitsCoverWholeRange }: Pick<Funnel, 'visitCountingSince' | 'visitsCoverWholeRange'>): string | null {
  if (!visitCountingSince) return words.never;
  return visitsCoverWholeRange ? null : words.sinceOnly(formatDay(visitCountingSince));
}

/** How many people came, started to pay, and paid. In counts: a share of a few people says nothing. */
export function FunnelPanel({ funnel }: { funnel: Funnel }) {
  const { steps } = funnelView(funnel);
  if (!steps.some(({ value }) => value)) return null;
  const gap = visitsGap(funnel);
  return (
    <Panel title={hubBusiness.overview.funnel}>
      <BarList
        label={hubBusiness.overview.funnel}
        rows={steps.map(({ key, label, value }) => ({ key, label, value: value ?? 0, text: value === null ? hubBusiness.overview.notCounted : formatCount(value) }))}
      />
      {gap && <p className="mt-4 text-ui-sm text-st-fg-2">{gap}</p>}
    </Panel>
  );
}
