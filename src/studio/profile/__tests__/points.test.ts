import type { GrowthHistoryEntry, GrowthMission, GrowthProgressStatus } from '../../../types/growth';
import { openMissions, stepName, stepPlace } from '../points/missionRules';
import { reasonOf } from '../points/PointsHistory';

const step = (stepKey: string, completed = false) => ({ stepKey, eventType: '', targetCount: 1, ordering: 1, currentCount: 0, completed });
const mission = (id: number, status: GrowthProgressStatus, steps = [step('upload_video')]) => ({ id, progress: { status }, steps }) as unknown as GrowthMission;
const ids = (missions: GrowthMission[]) => missions.map(({ id }) => id);

it('keeps the missions that can still be finished', () => {
  expect(ids(openMissions([mission(1, 'not_started'), mission(2, 'in_progress'), mission(3, 'completed'), mission(4, 'claimed'), mission(5, 'expired')], true))).toEqual([1, 2]);
});

it('where passes are closed, hides a mission that still needs one', () => {
  const missions = [mission(1, 'in_progress', [step('buy_pass')]), mission(2, 'in_progress', [step('buy_pass', true), step('connect_wallet')])];
  expect(ids(openMissions(missions, false))).toEqual([2]);
  expect(ids(openMissions(missions, true))).toEqual([1, 2]);
});

it('sends each step where it is done', () => {
  expect(stepPlace(step('connect_wallet'), true)).toBe('/profile');
  expect(stepPlace(step('complete_profile'), false)).toBe('/onboarding/web3');
  expect(stepPlace(step('complete_profile'), true)).toBeUndefined();
  expect(stepName(step('some_new_step'))).toBe('some new step');
});

it.each([
  [{ sourceType: 'growth_event', eventType: 'video_uploaded' }, 'Video uploaded'],
  [{ sourceType: 'mission', scoreCode: 'creator_launchpad_v1' }, 'Mission: Start as a creator'],
  [{ sourceType: 'mission', scoreCode: 'a_new_one' }, 'Mission completed'],
  [{ sourceType: 'admin_adjustment', eventType: null, scoreCode: null }, 'Change by Base.Tube'],
])('says in our words why the points moved: %j', (entry, words) => expect(reasonOf(entry as GrowthHistoryEntry)).toBe(words));
