import { useMemo } from 'react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { readPlan, type PlanModel } from './readPlan';

export const usePlan = (audit: ChannelPackagingAuditV2): PlanModel => useMemo(() => readPlan(audit), [audit]);
