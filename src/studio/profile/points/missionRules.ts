import type { GrowthMission, GrowthStepProgress } from '../../../types/growth';
import { profile } from '../../copy/profile';
import { ADD_VIDEOS, PASSES_OPEN } from '../../hub/nav';
import { PROFILE } from '../nav';

const text = profile.points;

/** Where a step is done. */
const PLACES: Record<string, string> = {
  connect_wallet: PROFILE,
  upload_video: ADD_VIDEOS,
  create_pass: '/creator-hub/create-content-pass',
  publish_pass: '/creator-hub/passes',
  buy_pass: '/discover',
};
const ABOUT_PASSES = new Set(['create_pass', 'publish_pass', 'buy_pass']);

export const missionTitle = (key: string, title: string): string => text.missionNames[key] ?? title;
export const stepName = ({ stepKey }: GrowthStepProgress): string => text.steps[stepKey] ?? stepKey.replace(/_/g, ' ');
/** The sign-up of a wallet has a last page. The one of an email ends by itself. */
export const stepPlace = ({ stepKey }: GrowthStepProgress, byEmail: boolean): string | undefined =>
  stepKey === 'complete_profile' && !byEmail ? '/onboarding/web3' : PLACES[stepKey];

/** The missions a person can still finish. Where passes are closed, a mission about passes cannot be. */
export const openMissions = (missions: readonly GrowthMission[], passesOpen = PASSES_OPEN): GrowthMission[] =>
  missions.filter(({ progress, steps }) =>
    (progress.status === 'not_started' || progress.status === 'in_progress')
    && (passesOpen || !steps.some(({ stepKey, completed }) => !completed && ABOUT_PASSES.has(stepKey))));
