import { wholePercentages } from '@/shared/domain/charts';
import { formatColones } from '@/shared/domain/money';
import { Donut } from '@/shared/ui/Donut';
import { cx } from '@/shared/ui/cx';
import { IconTile, type IconTileTone } from '@/shared/ui/IconTile';

import { shareOf, type Analytics } from '../domain/home';
import { HOME_MESSAGES } from '../messages.es';
import styles from './Home.module.css';

const CATEGORY_TONES: readonly IconTileTone[] = ['brand', 'gold', 'ok', 'deep', 'warn'];

/**
 * ¿Cómo pagan?, Por categoría and Lo que más se vende (RF-DSH-06, RF-DSH-07). With no
 * sales in the period they are replaced by one message (RF-DSH-10).
 */
export function SalesCharts({ analytics }: { analytics: Analytics }) {
  const m = HOME_MESSAGES;
  if (analytics.salesCount === 0) {
    return (
      <section className={cx(styles.card, styles.empty)}>
        <p className={styles.emptyTitle}>{m.emptyTitle}</p>
        <p className={styles.meta}>{m.emptyBody}</p>
      </section>
    );
  }

  const { mix } = analytics;
  const [cashPct = 0, installmentsPct = 0] = wholePercentages([
    mix.cashColones,
    mix.installmentsColones,
  ]);
  const topQty = analytics.topProducts[0]?.qty ?? 1;

  return (
    <>
      <section className={styles.card} aria-label={m.mixTitle}>
        <h3 className={styles.cardTitle}>{m.mixTitle}</h3>
        <div className={styles.donut}>
          <Donut
            segments={[
              { key: 'cash', value: mix.cashColones, tone: 'deep' },
              { key: 'installments', value: mix.installmentsColones, tone: 'gold' },
            ]}
            centerValue={String(analytics.salesCount)}
            centerLabel={m.mixCenter(analytics.salesCount)}
            description={m.mixDescription(cashPct, installmentsPct)}
          />
        </div>
        <ul className={styles.legend}>
          {[
            {
              key: 'cash',
              label: m.cash,
              amount: mix.cashColones,
              count: mix.cashCount,
              pct: cashPct,
            },
            {
              key: 'installments',
              label: m.installments,
              amount: mix.installmentsColones,
              count: mix.installmentsCount,
              pct: installmentsPct,
            },
          ].map((part) => (
            <li key={part.key}>
              <span className={styles.legendName}>
                <i
                  className={part.key === 'cash' ? styles.swatchCash : styles.swatchInstallments}
                />
                {part.label} <span className={styles.meta}>{m.salesCount(part.count)}</span>
              </span>
              <span>
                <strong>{formatColones(part.amount)}</strong>{' '}
                <span className={styles.meta}>{part.pct} %</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.card} aria-label={m.byCategoryTitle}>
        <h3 className={styles.cardTitle}>{m.byCategoryTitle}</h3>
        <ul className={styles.bars}>
          {analytics.byCategory.map((category, index) => {
            const pct = shareOf(category.amountColones, analytics.soldColones);
            return (
              <li key={category.categoryId}>
                <div className={styles.barRow}>
                  <IconTile
                    size="sm"
                    tone={CATEGORY_TONES[index % CATEGORY_TONES.length] ?? 'brand'}
                  >
                    {category.prefix}
                  </IconTile>
                  <span className={styles.main}>
                    <span className={styles.text}>{category.category}</span>
                    <span className={styles.meta}>{m.units(category.units)}</span>
                  </span>
                  <span className={styles.amount}>
                    {formatColones(category.amountColones)}
                    <span className={styles.meta}>{pct} %</span>
                  </span>
                </div>
                <div className={styles.track} aria-hidden="true">
                  <i style={{ width: `${String(pct)}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={styles.card} aria-label={m.topTitle}>
        <h3 className={styles.cardTitle}>{m.topTitle}</h3>
        <ol className={styles.bars}>
          {analytics.topProducts.map((product, index) => (
            <li key={product.productId}>
              <div className={styles.barRow}>
                <span className={styles.rank} aria-hidden="true">
                  {index + 1}
                </span>
                <span className={styles.main}>
                  <span className={styles.text}>{product.name}</span>
                  <span className={styles.meta}>{m.topQty(product.qty)}</span>
                </span>
                <span className={styles.amount}>{formatColones(product.amountColones)}</span>
              </div>
              <div className={styles.track} aria-hidden="true">
                <i style={{ width: `${String(shareOf(product.qty, topQty))}%` }} />
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
