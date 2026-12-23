import type {
  GrowthBalances,
  GrowthHistoryData,
  GrowthHistoryEntry,
  GrowthLeaderboardData,
  GrowthLeaderboardEntry,
  GrowthMeData,
  GrowthMission,
  GrowthMissionsData,
  GrowthVisibility,
} from '../types/growth';

const DEFAULT_VISIBILITY: GrowthVisibility = {
  activePhaseKeys: [],
  xpVisible: true,
  reputationVisible: false,
  creditsVisible: false,
  missionsEnabled: false,
  questsEnabled: false,
  leaderboardMode: 'xp',
  allocationMode: null,
};

export function normalizeGrowthVisibility(raw: any): GrowthVisibility {
  return {
    activePhaseKeys: Array.isArray(raw?.activePhaseKeys) ? raw.activePhaseKeys : [],
    xpVisible: raw?.xpVisible !== false,
    reputationVisible: Boolean(raw?.reputationVisible),
    creditsVisible: Boolean(raw?.creditsVisible),
    missionsEnabled: Boolean(raw?.missionsEnabled),
    questsEnabled: Boolean(raw?.questsEnabled),
    leaderboardMode: raw?.leaderboardMode || 'xp',
    allocationMode: raw?.allocationMode ?? null,
  };
}

export function normalizeGrowthBalances(raw: any): GrowthBalances {
  return {
    xp: raw?.xp == null ? null : Number(raw.xp),
    reputation: raw?.reputation == null ? null : Number(raw.reputation),
    credits: raw?.credits == null ? null : Number(raw.credits),
  };
}

export function normalizeGrowthMe(raw: any): GrowthMeData {
  const payload = raw?.data ?? raw;
  return {
    visibility: normalizeGrowthVisibility(payload?.visibility ?? DEFAULT_VISIBILITY),
    balances: normalizeGrowthBalances(payload?.balances),
    hiddenState: payload?.hiddenState ?? {},
    signals: Array.isArray(payload?.signals) ? payload.signals : [],
  };
}

export function normalizeGrowthMission(raw: any): GrowthMission {
  return {
    id: Number(raw?.id ?? 0),
    missionKey: raw?.missionKey ?? '',
    title: raw?.title ?? 'Untitled mission',
    description: raw?.description ?? '',
    visibility: raw?.visibility ?? 'public',
    reward: {
      layer: raw?.reward?.layer ?? 'xp',
      amount: Number(raw?.reward?.amount ?? 0),
    },
    progress: {
      status: raw?.progress?.status ?? 'not_started',
      current: Number(raw?.progress?.current ?? 0),
      completedAt: raw?.progress?.completedAt ?? null,
      rewardClaimedAt: raw?.progress?.rewardClaimedAt ?? null,
    },
    steps: Array.isArray(raw?.steps)
      ? raw.steps.map((step: any) => ({
          stepKey: step?.stepKey ?? '',
          eventType: step?.eventType ?? '',
          targetCount: Number(step?.targetCount ?? 0),
          ordering: Number(step?.ordering ?? 0),
          currentCount: Number(step?.currentCount ?? 0),
          completed: Boolean(step?.completed),
        }))
      : [],
  };
}

export function normalizeGrowthHistoryEntry(raw: any): GrowthHistoryEntry {
  return {
    id: raw?.id ?? '',
    accountId: raw?.account_id ?? raw?.accountId ?? null,
    userId: raw?.user_id ?? raw?.userId ?? '',
    layer: raw?.layer ?? 'xp',
    direction: raw?.direction ?? 'earn',
    amount: Number(raw?.amount ?? 0),
    scoreCode: raw?.score_code ?? raw?.scoreCode ?? null,
    sourceType: raw?.source_type ?? raw?.sourceType ?? null,
    sourceId: raw?.source_id ?? raw?.sourceId ?? null,
    eventType: raw?.event_type ?? raw?.eventType ?? null,
    ruleId: raw?.rule_id ?? raw?.ruleId ?? null,
    campaignId: raw?.campaign_id ?? raw?.campaignId ?? null,
    seasonId: raw?.season_id ?? raw?.seasonId ?? null,
    metadata: raw?.metadata ?? {},
    createdAt: raw?.created_at ?? raw?.createdAt ?? new Date().toISOString(),
  };
}

export function normalizeGrowthLeaderboardEntry(raw: any): GrowthLeaderboardEntry {
  return {
    rank: Number(raw?.rank ?? 0),
    userId: raw?.userId ?? raw?.user_id ?? '',
    username: raw?.username ?? 'anonymous',
    displayName: raw?.displayName ?? raw?.display_name ?? null,
    profileImageUrl: raw?.profileImageUrl ?? raw?.profile_image_url ?? null,
    score: Number(raw?.score ?? 0),
  };
}

export function normalizeGrowthLeaderboard(raw: any): GrowthLeaderboardData {
  const payload = raw?.data ?? raw;
  return {
    visibility: normalizeGrowthVisibility(payload?.visibility ?? DEFAULT_VISIBILITY),
    mode: payload?.mode ?? 'xp',
    visible: payload?.visible !== false,
    entries: Array.isArray(payload?.entries)
      ? payload.entries.map(normalizeGrowthLeaderboardEntry)
      : [],
  };
}

export function normalizeGrowthMissions(raw: any): GrowthMissionsData {
  const payload = raw?.data ?? raw;
  return {
    enabled: Boolean(payload?.enabled),
    visibility: normalizeGrowthVisibility(payload?.visibility ?? DEFAULT_VISIBILITY),
    items: Array.isArray(payload?.items) ? payload.items.map(normalizeGrowthMission) : [],
  };
}

export function normalizeGrowthHistory(raw: any): GrowthHistoryData {
  const payload = raw?.data ?? raw;
  return {
    visibility: normalizeGrowthVisibility(payload?.visibility ?? DEFAULT_VISIBILITY),
    entries: Array.isArray(payload?.entries) ? payload.entries.map(normalizeGrowthHistoryEntry) : [],
    pagination: {
      limit: Number(payload?.pagination?.limit ?? 20),
      offset: Number(payload?.pagination?.offset ?? 0),
      hasMore: Boolean(payload?.pagination?.hasMore),
    },
  };
}

export function getGrowthModeLabel(mode?: string | null): string {
  switch (mode) {
    case 'reputation':
      return 'Reputation';
    case 'credits':
      return 'Credits';
    default:
      return 'XP';
  }
}
