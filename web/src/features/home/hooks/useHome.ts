import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { queryKeys } from '@/shared/api/queryKeys';

import {
  fetchActivityPage,
  fetchAlerts,
  fetchAnalytics,
  fetchBadgeCounts,
} from '../api/homeRepository';
import { parsePeriod, type Period } from '../domain/home';

function periodKey(userId: string): string {
  return `inicio.periodo.${userId}`;
}

/**
 * The dashboard's period (RF-DSH-02): 7 días by default, remembered for each person
 * on this phone. A local preference, not business data.
 */
export function usePeriod(userId: string) {
  const [period, setPeriodState] = useState<Period>(() => {
    try {
      return parsePeriod(localStorage.getItem(periodKey(userId)));
    } catch {
      return parsePeriod(null);
    }
  });
  const setPeriod = useCallback(
    (next: Period) => {
      setPeriodState(next);
      try {
        localStorage.setItem(periodKey(userId), String(next));
      } catch {
        // Private mode: the choice lasts until the app is closed.
      }
    },
    [userId],
  );
  return { period, setPeriod };
}

export function useActivity() {
  return useInfiniteQuery({
    queryKey: ['activity'],
    queryFn: ({ pageParam }) => fetchActivityPage(pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? (lastPage.entries.at(-1)?.id ?? undefined) : undefined,
  });
}

export function useAlerts() {
  return useQuery({ queryKey: ['alerts'], queryFn: fetchAlerts });
}

export function useAnalytics(days: Period) {
  return useQuery({ queryKey: ['analytics', days], queryFn: () => fetchAnalytics(days) });
}

/** For the tab bar (F7-T05); the shell shows them only when the user can read the dashboard. */
export function useBadgeCounts(enabled: boolean) {
  return useQuery({ queryKey: queryKeys.badgeCounts(), queryFn: fetchBadgeCounts, enabled });
}
