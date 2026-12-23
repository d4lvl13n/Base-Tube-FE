export type GrowthLeaderboardMode = 'xp' | 'reputation' | 'credits';
export type GrowthRewardLayer = 'xp' | 'reputation' | 'credits';
export type GrowthProgressStatus = 'not_started' | 'in_progress' | 'completed' | 'claimed' | 'expired';
export type GrowthHistoryDirection = 'earn' | 'burn' | 'grant' | 'revoke' | 'adjust' | 'expire';
export type GrowthHistorySourceType =
  | 'growth_event'
  | 'mission'
  | 'quest'
  | 'reputation_signal'
  | 'admin_adjustment';

export interface GrowthVisibility {
  activePhaseKeys: string[];
  xpVisible: boolean;
  reputationVisible: boolean;
  creditsVisible: boolean;
  missionsEnabled: boolean;
  questsEnabled: boolean;
  leaderboardMode: GrowthLeaderboardMode;
  allocationMode: string | null;
}

export interface GrowthBalances {
  xp: number | null;
  reputation: number | null;
  credits: number | null;
}

export interface GrowthHiddenState {
  reputationTracked?: boolean;
}

export interface GrowthSignal {
  key?: string;
  label?: string;
  value?: string | number | boolean | null;
  [key: string]: unknown;
}

export interface GrowthMeData {
  visibility: GrowthVisibility;
  balances: GrowthBalances;
  hiddenState: GrowthHiddenState;
  signals: GrowthSignal[];
}

export interface GrowthStepProgress {
  stepKey: string;
  eventType: string;
  targetCount: number;
  ordering: number;
  currentCount: number;
  completed: boolean;
}

export interface GrowthMission {
  id: number;
  missionKey: string;
  title: string;
  description: string;
  visibility: string;
  reward: {
    layer: GrowthRewardLayer;
    amount: number;
  };
  progress: {
    status: GrowthProgressStatus;
    current: number;
    completedAt: string | null;
    rewardClaimedAt: string | null;
  };
  steps: GrowthStepProgress[];
}

export interface GrowthHistoryEntry {
  id: number | string;
  accountId?: number | null;
  userId: string;
  layer: GrowthRewardLayer;
  direction: GrowthHistoryDirection;
  amount: number;
  scoreCode: string | null;
  sourceType: GrowthHistorySourceType | string | null;
  sourceId: string | null;
  eventType: string | null;
  ruleId: number | null;
  campaignId: string | null;
  seasonId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface GrowthHistoryPagination {
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface GrowthLeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  displayName: string | null;
  profileImageUrl: string | null;
  score: number;
}

export interface GrowthMissionsData {
  enabled: boolean;
  visibility: GrowthVisibility;
  items: GrowthMission[];
}

export interface GrowthHistoryData {
  visibility: GrowthVisibility;
  entries: GrowthHistoryEntry[];
  pagination: GrowthHistoryPagination;
}

export interface GrowthLeaderboardData {
  visibility: GrowthVisibility;
  mode: GrowthLeaderboardMode;
  visible: boolean;
  entries: GrowthLeaderboardEntry[];
}
