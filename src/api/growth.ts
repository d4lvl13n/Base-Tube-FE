import api from './index';
import type {
  GrowthHistoryData,
  GrowthLeaderboardData,
  GrowthMeData,
  GrowthMissionsData,
} from '../types/growth';
import {
  normalizeGrowthHistory,
  normalizeGrowthLeaderboard,
  normalizeGrowthMe,
  normalizeGrowthMissions,
} from '../utils/growth';

export const growthApi = {
  async getGrowthMe(): Promise<GrowthMeData> {
    const response = await api.get('/api/v1/growth/me');
    return normalizeGrowthMe(response.data);
  },

  async getGrowthMissions(): Promise<GrowthMissionsData> {
    const response = await api.get('/api/v1/growth/me/missions');
    return normalizeGrowthMissions(response.data);
  },

  async getGrowthHistory(params?: {
    limit?: number;
    offset?: number;
    layer?: 'xp' | 'reputation' | 'credits';
  }): Promise<GrowthHistoryData> {
    const response = await api.get('/api/v1/growth/me/history', { params });
    return normalizeGrowthHistory(response.data);
  },

  async getGrowthLeaderboard(params?: {
    limit?: number;
    mode?: 'xp' | 'reputation' | 'credits';
  }): Promise<GrowthLeaderboardData> {
    const response = await api.get('/api/v1/growth/leaderboard', { params });
    return normalizeGrowthLeaderboard(response.data);
  },
};
