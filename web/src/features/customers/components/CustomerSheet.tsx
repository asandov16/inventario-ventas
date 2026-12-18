import { useState } from 'react';

import { GUIDE_TARGETS } from '@/shared/domain/guideTargets';
import { formatDayLabel } from '@/shared/domain/dates';
import { formatColones } from '@/shared/domain/money';
import { formatPhone } from '@/shared/domain/phone';
import { usePermission } from '@/shared/hooks/usePermission';
import { useUrlSheet } from '@/shared/hooks/useUrlSheet';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { cx } from '@/shared/ui/cx';
import { ErrorState, Loading } from '@/shared/ui/ErrorState';
import { Kpi, KpiGrid } from '@/shared/ui/Kpi';
import { Sheet } from '@/shared/ui/Sheet';

import type { CustomerRecentSale, CustomerRecord } from '../domain/customerRecord';
import { useCustomerRecord } from '../hooks/useCustomerRecord';
import { CUSTOMERS_MESSAGES } from '../messages.es';
import styles from './CustomerRecord.module.css';
import { EditCustomerForm } from './EditCustomerForm';

/** URL parameter of the customer record, the same from every section: ?cliente=<id>. */
export const CUSTOMER_SHEET_PARAM = 'cliente';
/** The shared sale sheet (rendered by the app shell) opens with ?venta=<id>. */
const SALE_SHEET_PARAM = 'venta';

const MESSAGES = CUSTOMERS_MESSAGES.record;

/**
 * The customer record (ficha del cliente, plan PR 5), rendered once by the app shell so a
 * sale, an account or Historial → Clientes open it with ?cliente=<id>. Facts only, exactly
 * as the database returned them; the Vendedor sees the same (there are no costs in it).
 */
export function CustomerSheet() {
  const sheet = useUrlSheet(CUSTOMER_SHEET_PARAM);
  const record = useCustomerRecord(sheet.value);

  return (
    <Sheet
      open={sheet.isOpen}
      title={record.data?.customer.name ?? MESSAGES.sheetTitle}
      onClose={sheet.close}
      guide={GUIDE_TARGETS.customerRecord}
    >
      {record.isPending ? (
        <Loading label={MESSAGES.loading} />
      ) : record.isError ? (
        <ErrorState
          message={record.error.message}
          onRetry={() => {
            void record.refetch();
          }}
        />
      ) : (
        <RecordBody
          record={record.data}
          onOpenSale={(saleId) => {
            sheet.switchTo(SALE_SHEET_PARAM, saleId);
          }}
        />
      )}
    </Sheet>
  );
}

function RecordBody({
  record,
  onOpenSale,
}: {
  record: CustomerRecord;
  onOpenSale: (saleId: string) => void;
}) {
  const canEdit = usePermission('customers.edit');
  const [isEditing, setIsEditing] = useState(false);
  const { customer, onTime } = record;

  return (
    <>
      <div className={styles.card}>
        <p className={styles.name}>{customer.name}</p>
        <p className={styles.muted}>📱 {formatPhone(customer.phoneE164)}</p>
        <p className={styles.muted}>
          {customer.whatsappOptIn ? MESSAGES.whatsappYes : MESSAGES.whatsappNo}
        </p>
        {canEdit &&
          (isEditing ? (
            <EditCustomerForm
              customer={customer}
              onDone={() => {
                setIsEditing(false);
              }}
            />
          ) : (
            <Button
              variant="ghost"
              className={styles.edit}
              data-guide={GUIDE_TARGETS.customerEdit}
              onClick={() => {
                setIsEditing(true);
              }}
            >
              {MESSAGES.edit}
            </Button>
          ))}
      </div>

      <div className={styles.kpis}>
        <KpiGrid>
          <Kpi
            label={MESSAGES.owes}
            value={formatColones(customer.balanceColones)}
            hint={MESSAGES.owesHint(
              customer.overdueColones > 0 ? formatColones(customer.overdueColones) : null,
            )}
          />
          <Kpi
            label={MESSAGES.purchases}
            value={String(record.purchases)}
            hint={MESSAGES.purchasesHint(record.cashCount, record.installmentsCount)}
          />
          <Kpi
            label={MESSAGES.totalBought}
            value={formatColones(record.totalBoughtColones)}
            hint={MESSAGES.totalBoughtHint(
              record.firstPurchaseAt ? formatDayLabel(new Date(record.firstPurchaseAt)) : null,
            )}
          />
          <Kpi
            label={MESSAGES.onTime}
            value={
              onTime.counted > 0
                ? MESSAGES.onTimeValue(onTime.paidOnTime, onTime.counted)
                : MESSAGES.onTimeNone
            }
            hint={
              onTime.counted > 0 ? MESSAGES.onTimeHint(onTime.counted) : MESSAGES.onTimeNoneHint
            }
          />
        </KpiGrid>
      </div>

      {record.recentSales.length === 0 ? (
        <p className={styles.muted}>{MESSAGES.noPurchases}</p>
      ) : (
        <>
          {record.topProducts.length > 0 && (
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>{MESSAGES.topProductsTitle}</h3>
              <ul className={styles.plain}>
                {record.topProducts.map((product) => (
                  <li key={product.productId}>
                    <span>{product.name}</span>
                    <span className={styles.muted}>{MESSAGES.topProductLine(product.qty)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <h3 className={styles.cardTitle}>{MESSAGES.recentTitle}</h3>
          <ul className={styles.list}>
            {record.recentSales.map((sale) => (
              <li key={sale.id}>
                <button
                  type="button"
                  className={styles.row}
                  aria-label={MESSAGES.openSale(sale.folio)}
                  onClick={() => {
                    onOpenSale(sale.id);
                  }}
                >
                  <span className={styles.main}>
                    <span className={styles.rowName}>
                      {MESSAGES.recentLine(
                        sale.folio,
                        formatDayLabel(new Date(sale.clientCreatedAt)),
                      )}
                    </span>
                  </span>
                  <span className={styles.end}>
                    <span className={cx(styles.amount, sale.status === 'voided' && styles.struck)}>
                      {formatColones(sale.totalColones)}
                    </span>
                    <RecentSaleBadge sale={sale} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function RecentSaleBadge({ sale }: { sale: CustomerRecentSale }) {
  const labels = MESSAGES.status;
  if (sale.status === 'voided') return <Badge kind="muted">{labels.voided}</Badge>;
  if (sale.type === 'cash') return <Badge kind="brand">{labels.cash}</Badge>;
  if (sale.status === 'paid') return <Badge kind="ok">{labels.paid}</Badge>;
  if (sale.status === 'overdue') return <Badge kind="bad">{labels.overdue}</Badge>;
  return <Badge kind="gold">{sale.isLegacy ? labels.legacy : labels.installments}</Badge>;
}
