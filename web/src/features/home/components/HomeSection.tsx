import { useCurrentProfile } from '@/features/session';
import { formatLongDate } from '@/shared/domain/dates';
import { GUIDE_TARGETS } from '@/shared/domain/guideTargets';
import { ErrorState, Loading } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Segmented } from '@/shared/ui/Segmented';

import { firstName, greetingFor, parsePeriod, PERIODS } from '../domain/home';
import { useAnalytics, usePeriod } from '../hooks/useHome';
import { HOME_MESSAGES } from '../messages.es';
import { AttentionCard } from './AttentionCard';
import styles from './Home.module.css';
import { LatestActivity } from './LatestActivity';
import { SalesCharts } from './SalesCharts';
import { SalesSummary } from './SalesSummary';

/**
 * Inicio is the dashboard (ADR-046, CU-12, CU-13): one period for everything, what
 * was sold and collected, what needs attention, how customers pay, what sells and
 * what just happened.
 */
export function HomeSection() {
  const profile = useCurrentProfile();
  const { period, setPeriod } = usePeriod(profile.userId);
  const analytics = useAnalytics(period);
  const now = new Date();
  const m = HOME_MESSAGES;

  return (
    <>
      <PageTitle
        title={m.greeting[greetingFor(now.getHours())](firstName(profile.fullName))}
        aside={formatLongDate(now)}
      />
      <Segmented<string>
        label={m.periodLabel}
        value={String(period)}
        onChange={(value) => {
          setPeriod(parsePeriod(value));
        }}
        segments={PERIODS.map((days) => ({ value: String(days), label: m.periods[days] }))}
        guide={GUIDE_TARGETS.homePeriod}
      />

      <div className={styles.dashboard}>
        {analytics.isPending ? (
          <Loading label={m.loading} />
        ) : analytics.isError ? (
          <ErrorState
            message={analytics.error.message}
            onRetry={() => {
              void analytics.refetch();
            }}
          />
        ) : (
          <SalesSummary analytics={analytics.data} />
        )}
        <AttentionCard />
        {analytics.data && <SalesCharts analytics={analytics.data} />}
        <LatestActivity />
      </div>
    </>
  );
}
