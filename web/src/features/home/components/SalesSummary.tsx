import { formatColones } from '@/shared/domain/money';
import { AreaSpark } from '@/shared/ui/AreaSpark';
import { HeroCard } from '@/shared/ui/HeroCard';
import { StatTile } from '@/shared/ui/StatTile';

import { percentChange, shareOf, type Analytics } from '../domain/home';
import { HOME_MESSAGES } from '../messages.es';
import styles from './Home.module.css';

/**
 * The top of the dashboard (RF-DSH-03, RF-DSH-04): what was sold against the
 * period before, with its trend, then Cobrado and Ganancia (Venta promedio for
 * the Vendedor). Nothing here is tappable (RF-DSH-09).
 */
export function SalesSummary({ analytics }: { analytics: Analytics }) {
  const m = HOME_MESSAGES;
  const sales = m.salesCount(analytics.salesCount);
  const previous = m.previousName[analytics.days];
  const change = percentChange(analytics.soldColones, analytics.soldPreviousColones);
  const profit = analytics.grossProfitColones;

  return (
    <div className={styles.summary}>
      <HeroCard
        label={m.soldLabel[analytics.days]}
        value={formatColones(analytics.soldColones)}
        chip={change === null ? undefined : m.change(change)}
        note={change === null ? m.nothingToCompare(sales, previous) : m.versus(previous, sales)}
      >
        {analytics.salesCount > 0 && (
          <AreaSpark points={analytics.trend} description={m.trendLabel[analytics.days]} />
        )}
      </HeroCard>
      <div className={styles.tiles}>
        <StatTile
          label={m.collected}
          value={formatColones(analytics.collectedColones)}
          note={m.paymentsCount(analytics.paymentsCount)}
          bar={{
            percent: shareOf(analytics.collectedColones, analytics.soldColones),
            tone: 'ok',
          }}
        />
        {profit === null ? (
          <StatTile
            tone="gold"
            label={m.average}
            value={formatColones(analytics.averageSaleColones)}
            note={m.averageHint}
          />
        ) : (
          <StatTile
            tone="gold"
            label={m.profit}
            value={formatColones(profit)}
            note={m.margin(Math.round(analytics.marginPct ?? 0))}
            bar={{ percent: Math.round(analytics.marginPct ?? 0), tone: 'brand' }}
          />
        )}
      </div>
    </div>
  );
}
