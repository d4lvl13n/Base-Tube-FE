import type { BaselineProvenance, PublicReference } from '../../types/publicChannelAudit';
import { channel as copy } from '../copy/channel';
import { formatTime } from '../plan/format';
import { number, roundRatio } from './format';

const words = copy.peers;

/** "About 49× the median of its channel": rounded, and never without what it is compared with. */
export const ratioText = ({ baseline }: Pick<PublicReference, 'baseline'>): string =>
  baseline.ratio === null ? words.noRatio : words.times(roundRatio(baseline.ratio), Boolean(baseline.provenance?.selection));

const present = (line: string | false | null | undefined): line is string => Boolean(line);
const limit = <T,>(value: number | null | undefined, format: (value: number) => T): T | null => (typeof value === 'number' ? format(value) : null);

/** Which videos were close enough in age and length to compare with. */
export function comparisonRules({ selection, rules }: BaselineProvenance): string[] {
  if (!selection) {
    const { ageDays, durationSeconds } = rules;
    return [
      ageDays && words.ageBand(number(ageDays.minExclusive), limit(ageDays.maxInclusive, number)),
      durationSeconds && words.durationBand(formatTime(durationSeconds.minExclusive), limit(durationSeconds.maxInclusive, formatTime)),
      rules.ageSource,
    ].filter(present);
  }
  const stage = selection.selectedStage === null ? undefined : selection.stages[selection.selectedStage];
  if (!stage) return [words.notEnough, rules.ageSource].filter(present);
  const whole = (value: number) => number(Math.round(value));
  return [
    stage.ageMinDays !== null && words.ageBand(whole(stage.ageMinDays), limit(stage.ageMaxDays, whole)),
    stage.durationMinSeconds !== null && words.durationBand(formatTime(stage.durationMinSeconds), limit(stage.durationMaxSeconds, formatTime)),
    selection.expanded && words.widened,
    rules.ageSource,
  ].filter(present);
}
