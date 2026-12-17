import { useState } from 'react';
import { useNavigate } from 'react-router';

import { SALE_SHEET_PARAM } from '@/features/sales';
import { formatShortDate } from '@/shared/domain/dates';
import { formatColones } from '@/shared/domain/money';
import { GUIDE_TARGETS } from '@/shared/domain/guideTargets';
import { useUrlSheet } from '@/shared/hooks/useUrlSheet';
import { ErrorState, Loading } from '@/shared/ui/ErrorState';
import { IconTile } from '@/shared/ui/IconTile';

import { attentionList, type HomeAlert } from '../domain/home';
import { useAlerts } from '../hooks/useHome';
import { HOME_MESSAGES } from '../messages.es';
import styles from './Home.module.css';

function texts(alert: HomeAlert): { title: string; detail: string; mark: string } {
  const a = HOME_MESSAGES.alert;
  const amount = alert.amount ?? 0;
  const folio = String(alert.folio ?? '—');
  const date = alert.dueDate ? formatShortDate(alert.dueDate) : '—';
  switch (alert.kind) {
    case 'overdue_installment':
      return {
        title: a.overdue_installment(alert.title, formatColones(amount)),
        detail: a.overdue_installmentDetail(folio, date),
        mark: '!',
      };
    case 'upcoming_installment':
      return {
        title: a.upcoming_installment(alert.title),
        detail: a.upcoming_installmentDetail(date, formatColones(amount)),
        mark: '⏰',
      };
    case 'out_of_stock':
      return { title: a.out_of_stock(alert.title), detail: a.productDetail, mark: '0' };
    case 'low_stock':
      return {
        title: a.low_stock(alert.title, String(amount)),
        detail: a.productDetail,
        mark: String(amount),
      };
  }
}

/**
 * Necesita atención (RF-DSH-05, CU-12): urgent first, three unless the person asks
 * for all. The only part of the dashboard that opens something: a sale's sheet here
 * in Inicio, or the product in Inventario.
 */
export function AttentionCard() {
  const alerts = useAlerts();
  const navigate = useNavigate();
  const saleSheet = useUrlSheet(SALE_SHEET_PARAM);
  const [showAll, setShowAll] = useState(false);
  const m = HOME_MESSAGES;

  const body = () => {
    if (alerts.isPending) return <Loading label={m.loading} />;
    if (alerts.isError) {
      return (
        <ErrorState
          message={alerts.error.message}
          onRetry={() => {
            void alerts.refetch();
          }}
        />
      );
    }
    const list = attentionList(alerts.data, showAll);
    if (list.total === 0) {
      return (
        <>
          <p className={styles.allGood}>{m.allGood}</p>
          <p className={styles.meta}>{m.allGoodBody}</p>
        </>
      );
    }
    return (
      <>
        <ul className={styles.list}>
          {list.shown.map((alert) => {
            const { title, detail, mark } = texts(alert);
            const isUrgent = alert.severity === 'urgent';
            return (
              <li key={`${alert.kind}-${alert.entityId}`}>
                <button
                  type="button"
                  className={styles.row}
                  onClick={() => {
                    if (alert.entity === 'sale') saleSheet.open(alert.entityId);
                    else void navigate(`/inventario?producto=${alert.entityId}`);
                  }}
                >
                  <IconTile size="sm" tone={isUrgent ? 'bad' : 'warn'}>
                    {mark}
                  </IconTile>
                  <span className={styles.main}>
                    <span className={styles.text}>{title}</span>
                    <span className={styles.meta}>
                      {isUrgent && <strong className={styles.urgent}>{m.urgent} · </strong>}
                      {detail}
                    </span>
                  </span>
                  <span className={styles.chevron} aria-hidden="true">
                    ›
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {list.hasMore && (
          <button
            type="button"
            className={styles.moreLink}
            onClick={() => {
              setShowAll(!showAll);
            }}
          >
            {showAll ? m.attentionLess : m.attentionAll(list.total)}
          </button>
        )}
      </>
    );
  };

  const count = alerts.data?.length ?? 0;
  return (
    <section
      className={styles.card}
      aria-label={m.attentionTitle}
      data-guide={GUIDE_TARGETS.homeAttention}
    >
      <h3 className={styles.cardTitle}>
        {m.attentionTitle}
        {count > 0 && <span className={styles.countBadge}>{m.attentionCount(count)}</span>}
      </h3>
      {body()}
    </section>
  );
}
