import { useState, type ComponentType } from 'react';
import { useSearchParams } from 'react-router';

import { CUSTOMER_SHEET_PARAM } from '@/features/customers';

import { GUIDE_TARGETS } from '@/shared/domain/guideTargets';
import { formatDayLabel, formatShortDate, formatTime } from '@/shared/domain/dates';
import { formatColones } from '@/shared/domain/money';
import { formatPhone } from '@/shared/domain/phone';
import { usePermission } from '@/shared/hooks/usePermission';
import { useUnsavedChangesGuard } from '@/shared/hooks/useUnsavedChangesGuard';
import { useUrlSheet } from '@/shared/hooks/useUrlSheet';
import { Banner } from '@/shared/ui/Banner';
import { Button } from '@/shared/ui/Button';
import { ErrorState, Loading } from '@/shared/ui/ErrorState';
import { Sheet } from '@/shared/ui/Sheet';

import type { SaleDetail } from '../domain/saleDetail';
import { useSaleDetail } from '../hooks/useSaleDetail';
import { SALES_MESSAGES } from '../messages.es';
import { PaymentPlanCard } from './PaymentPlanCard';
import styles from './SaleDetail.module.css';
import { SaleStatusBadge } from './SaleStatusBadge';
import { VoidPanel } from './VoidPanel';

/** URL parameter of the sale sheet, the same from every section: ?venta=<id> (ADR-037). */
export const SALE_SHEET_PARAM = 'venta';
/** Set by Vender right after registering: the sheet opens with the confirmation. */
export const JUST_REGISTERED_PARAM = 'registrada';

/**
 * What the account block of an installment sale receives (ADR-045). The block
 * lives in Por cobrar and the app shell passes it in, so sales never imports it.
 */
export interface SaleAccountSectionProps {
  sale: SaleDetail;
  /** True while a typed payment would be lost by closing the sheet. */
  onDirtyChange: (isDirty: boolean) => void;
}

function dayAndTime(instant: string): string {
  const date = new Date(instant);
  return `${formatDayLabel(date)} · ${formatTime(date)}`;
}

interface SaleDetailSheetProps {
  /** Payments, installments and the reminder of an installment sale. */
  accountSection?: ComponentType<SaleAccountSectionProps>;
}

/**
 * The one sheet of a sale and its account (F5-T02, ADR-045), rendered once by the
 * app shell so Vender, Historial, Por cobrar, Inicio and the customer record open
 * the same thing with ?venta=<id>. Everything shown is what the database returned.
 */
export function SaleDetailSheet({ accountSection }: SaleDetailSheetProps) {
  const sheet = useUrlSheet(SALE_SHEET_PARAM);
  const [searchParams] = useSearchParams();
  const justRegistered = searchParams.get(JUST_REGISTERED_PARAM) === '1';
  const detail = useSaleDetail(sheet.value);
  const [isDirty, setIsDirty] = useState(false);
  const guardLeave = useUnsavedChangesGuard(isDirty);

  return (
    <Sheet
      open={sheet.isOpen}
      title={
        detail.data
          ? SALES_MESSAGES.saleDoneTitle(detail.data.folio)
          : SALES_MESSAGES.saleSheetTitle
      }
      onClose={() => {
        void guardLeave(sheet.close);
      }}
      guide={GUIDE_TARGETS.saleSheet}
    >
      {detail.isPending ? (
        <Loading label={SALES_MESSAGES.saleLoading} />
      ) : detail.isError ? (
        <ErrorState
          message={detail.error.message}
          onRetry={() => {
            void detail.refetch();
          }}
        />
      ) : (
        <SaleBody
          key={detail.data.id}
          sale={detail.data}
          justRegistered={justRegistered}
          AccountSection={accountSection}
          onDirtyChange={setIsDirty}
          onClose={sheet.close}
          onOpenCustomer={(customerId) => {
            void guardLeave(() => {
              sheet.switchTo(CUSTOMER_SHEET_PARAM, customerId);
            });
          }}
        />
      )}
    </Sheet>
  );
}

interface SaleBodyProps {
  sale: SaleDetail;
  justRegistered: boolean;
  AccountSection: ComponentType<SaleAccountSectionProps> | undefined;
  onDirtyChange: (isDirty: boolean) => void;
  onClose: () => void;
  onOpenCustomer: (customerId: string) => void;
}

function SaleBody({
  sale,
  justRegistered,
  AccountSection,
  onDirtyChange,
  onClose,
  onOpenCustomer,
}: SaleBodyProps) {
  const canVoid = usePermission('sales.void');
  const isInstallments = sale.type === 'installments';
  const isLegacy = sale.source === 'legacy_import';
  const firstInstallment = sale.installments[0];
  const summary = sale.customerSummary;

  return (
    <>
      {justRegistered && sale.status !== 'voided' && (
        <div className={styles.block}>
          <Banner kind="ok" title={SALES_MESSAGES.saleDoneBanner(sale.folio)}>
            {isInstallments && firstInstallment
              ? SALES_MESSAGES.saleDoneFirstInstallment(
                  formatColones(firstInstallment.amountColones),
                  formatShortDate(firstInstallment.dueDate),
                )
              : SALES_MESSAGES.saleDoneCashBody(
                  [
                    formatColones(sale.totalColones),
                    sale.paymentMethodName,
                    sale.customer.name,
                  ].filter((part): part is string => Boolean(part)),
                )}
          </Banner>
        </div>
      )}

      <div className={styles.headerRow}>
        <SaleStatusBadge
          status={sale.status}
          type={sale.type}
          source={sale.source}
          months={sale.months}
          paymentMethodName={sale.paymentMethodName}
        />
        <span className={styles.muted}>
          {SALES_MESSAGES.soldBy(dayAndTime(sale.clientCreatedAt), sale.sellerName)}
        </span>
      </div>

      <button
        type="button"
        className={styles.customerCard}
        aria-label={SALES_MESSAGES.openCustomerRecord(sale.customer.name)}
        onClick={() => {
          onOpenCustomer(sale.customer.id);
        }}
      >
        <span className={styles.initial} aria-hidden="true">
          {sale.customer.name.trim().charAt(0).toUpperCase()}
        </span>
        <span className={styles.customerText}>
          <span className={styles.customerName}>{sale.customer.name}</span>
          <span className={styles.muted}>
            {formatPhone(sale.customer.phoneE164)} · {SALES_MESSAGES.viewRecord}
          </span>
          {summary.balanceColones > 0 && (
            <span className={styles.muted}>
              {SALES_MESSAGES.customerOwes(
                formatColones(summary.balanceColones),
                summary.openSales,
              )}
            </span>
          )}
        </span>
        <span className={styles.chevron} aria-hidden="true">
          ›
        </span>
      </button>

      {sale.voidedAt && (
        <div className={styles.block}>
          <Banner
            kind="info"
            title={SALES_MESSAGES.voidedBy(sale.voidedByName ?? '—', dayAndTime(sale.voidedAt))}
          >
            {sale.voidReason && SALES_MESSAGES.voidedReason(sale.voidReason)}
          </Banner>
        </div>
      )}

      {isInstallments && !sale.voidedAt ? (
        AccountSection ? (
          <AccountSection sale={sale} onDirtyChange={onDirtyChange} />
        ) : (
          <PaymentPlanCard sale={sale} />
        )
      ) : (
        <div className={styles.bigTotal}>
          <strong className={sale.voidedAt ? styles.struck : undefined}>
            {formatColones(sale.totalColones)}
          </strong>
        </div>
      )}

      <h3 className={styles.sectionLabel}>{SALES_MESSAGES.productsTitle}</h3>
      <ul className={styles.lines}>
        {isLegacy ? (
          <li>
            <span>
              <span className={styles.lineName}>{sale.description}</span>
              <span className={styles.muted}>{SALES_MESSAGES.legacyNote}</span>
            </span>
          </li>
        ) : (
          sale.items.map((item) => (
            <li key={item.productId}>
              <span>
                <span className={styles.lineName}>{item.productName}</span>
                <span className={styles.muted}>
                  {SALES_MESSAGES.itemLine(item.qty, formatColones(item.unitPriceColones))}
                </span>
              </span>
              <strong>{formatColones(item.subtotalColones)}</strong>
            </li>
          ))
        )}
        <li className={styles.totalLine}>
          <strong>{SALES_MESSAGES.total}</strong>
          <strong className={sale.voidedAt ? styles.struck : undefined}>
            {formatColones(sale.totalColones)}
          </strong>
        </li>
      </ul>

      {justRegistered && (
        <Button block onClick={onClose}>
          {SALES_MESSAGES.newSale}
        </Button>
      )}
      {canVoid && !sale.voidedAt && <VoidPanel sale={sale} />}
    </>
  );
}
