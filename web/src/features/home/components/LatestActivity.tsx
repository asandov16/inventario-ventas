import { formatRelativeTime } from '@/shared/domain/dates';
import { formatColones } from '@/shared/domain/money';
import { Badge } from '@/shared/ui/Badge';
import { cx } from '@/shared/ui/cx';
import { ErrorState, Loading } from '@/shared/ui/ErrorState';

import {
  activityIcon,
  dataList,
  dataNumber,
  dataText,
  isJustSaved,
  type ActivityEntry,
} from '../domain/home';
import { useActivity } from '../hooks/useHome';
import { HOME_MESSAGES } from '../messages.es';
import styles from './Home.module.css';

/** How many entries the dashboard shows (RF-DSH-08). */
const LATEST_COUNT = 6;

/** The sentence of an entry, written from its type and data (the log stores facts, not text). */
function describe(entry: ActivityEntry): string {
  const t = HOME_MESSAGES.activity;
  const text = (key: string) => dataText(entry, key) ?? '—';
  switch (entry.type) {
    case 'sale':
      return t.sale(text('folio'), text('customer_name'));
    case 'legacy_balance':
      return t.legacy_balance(text('customer_name'));
    case 'payment':
      return t.payment(text('customer_name'), text('folio'));
    case 'void':
      return t.void(text('folio'), dataText(entry, 'reason'));
    case 'restock':
      return t.restock(String(dataNumber(entry, 'qty_delta') ?? '—'), text('product_name'));
    case 'adjustment':
      return t.adjustment(text('product_name'), dataText(entry, 'reason'));
    case 'product_created':
      return t.product_created(text('product_name'), text('code'));
    case 'customer_created':
      return t.customer_created(text('customer_name'));
    case 'reminder':
      return t.reminder(text('customer_name'), text('folio'));
    case 'customer_updated':
      return t.customer_updated(
        text('customer_name'),
        dataList(entry, 'fields').map((field) => HOME_MESSAGES.customerFields[field] ?? field),
      );
  }
}

/**
 * Lo último que pasó (RF-DSH-08): the six latest entries, written as sentences, with
 * what was just saved highlighted (RF-FB-07). Read only, like the rest of the dashboard.
 */
export function LatestActivity() {
  const activity = useActivity();
  const m = HOME_MESSAGES;
  const now = new Date();

  const body = () => {
    if (activity.isPending) return <Loading label={m.activityLoading} />;
    if (activity.isError) {
      return (
        <ErrorState
          message={activity.error.message}
          onRetry={() => {
            void activity.refetch();
          }}
        />
      );
    }
    const entries = activity.data.pages.flatMap((page) => page.entries).slice(0, LATEST_COUNT);
    if (entries.length === 0) {
      return (
        <>
          <p className={styles.text}>{m.activityEmptyTitle}</p>
          <p className={styles.meta}>{m.activityEmptyBody}</p>
        </>
      );
    }
    return (
      <ul className={styles.list}>
        {entries.map((entry) => {
          const isNew = isJustSaved(entry.createdAt, now);
          return (
            <li key={entry.id} className={cx(styles.row, isNew && styles.justSaved)}>
              <span className={styles.icon} aria-hidden="true">
                {activityIcon(entry.type)}
              </span>
              <span className={styles.main}>
                <span className={styles.text}>
                  {describe(entry)}
                  {isNew && (
                    <>
                      {' '}
                      <Badge kind="ok">{m.justSaved}</Badge>
                    </>
                  )}
                </span>
                <span className={styles.meta}>
                  {m.activityMeta(formatRelativeTime(new Date(entry.createdAt)), entry.actorName)}
                </span>
              </span>
              {entry.amountColones !== null && (
                <span className={styles.amount}>{formatColones(entry.amountColones)}</span>
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <section className={styles.card} aria-label={m.latestTitle}>
      <h3 className={styles.cardTitle}>{m.latestTitle}</h3>
      {body()}
    </section>
  );
}
