import { useState } from 'react';

import { PaymentPlanCard, usePaymentMethods, type SaleAccountSectionProps } from '@/features/sales';
import { formatShortDate } from '@/shared/domain/dates';
import { formatColones } from '@/shared/domain/money';
import { usePermission } from '@/shared/hooks/usePermission';
import { Banner } from '@/shared/ui/Banner';
import { Button } from '@/shared/ui/Button';
import { HeroCard } from '@/shared/ui/HeroCard';

import type { PaymentOutcome } from '../hooks/useReceivables';
import { RECEIVABLES_MESSAGES } from '../messages.es';
import { PaymentForm } from './PaymentForm';
import styles from './Receivables.module.css';
import { ReminderCard } from './ReminderCard';

type SavedPayment = Extract<PaymentOutcome, { type: 'saved' }>;

function dueNote(sale: SaleAccountSectionProps['sale']): string {
  if (sale.overdueColones > 0) {
    return RECEIVABLES_MESSAGES.overdueNote(formatColones(sale.overdueColones));
  }
  return sale.nextDueDate
    ? RECEIVABLES_MESSAGES.nextDueNote(formatShortDate(sale.nextDueDate))
    : RECEIVABLES_MESSAGES.noDueNote;
}

/**
 * The account part of the sale sheet (F5-T06/T07, ADR-045): what is left to pay,
 * "¿Cuánto pagó hoy?", the installments and payments, and the WhatsApp reminder.
 * The app shell hands it to the sale sheet, so the sale and its account are one sheet.
 */
export function SaleAccount({ sale, onDirtyChange }: SaleAccountSectionProps) {
  const canCollect = usePermission('payments.create');
  const canRemind = usePermission('reminders.send');
  const paymentMethods = usePaymentMethods();
  const [lastPayment, setLastPayment] = useState<SavedPayment | null>(null);
  const [showForm, setShowForm] = useState(true);
  const isOpen = sale.balanceColones > 0 && !sale.voidedAt;
  const progressPct = Math.min(100, sale.progressPct);

  return (
    <>
      {lastPayment && (
        <div className={styles.block}>
          {lastPayment.balanceColones === 0 ? (
            <Banner kind="ok" title={RECEIVABLES_MESSAGES.paidOffTitle}>
              {RECEIVABLES_MESSAGES.paidOffBody(
                formatColones(lastPayment.amountColones),
                sale.customer.name,
              )}
            </Banner>
          ) : (
            <Banner
              kind="ok"
              title={RECEIVABLES_MESSAGES.paymentSavedTitle(
                formatColones(lastPayment.amountColones),
              )}
            >
              {RECEIVABLES_MESSAGES.paymentSavedBody(formatColones(lastPayment.balanceColones))}
            </Banner>
          )}
        </div>
      )}

      <div className={styles.block}>
        <HeroCard
          label={
            sale.balanceColones > 0
              ? RECEIVABLES_MESSAGES.balanceLabel
              : RECEIVABLES_MESSAGES.paidOffTitle
          }
          value={formatColones(sale.balanceColones)}
          note={`${RECEIVABLES_MESSAGES.purchaseNote(formatColones(sale.totalColones), sale.months)} · ${dueNote(sale)}`}
        >
          <div className={styles.heroProgress}>
            <div
              className={styles.heroBar}
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={RECEIVABLES_MESSAGES.progress(progressPct)}
            >
              <i style={{ width: `${String(progressPct)}%` }} />
            </div>
            <span>{RECEIVABLES_MESSAGES.progress(progressPct)}</span>
          </div>
        </HeroCard>
      </div>

      {isOpen &&
        canCollect &&
        (showForm ? (
          <PaymentForm
            // A fresh balance starts a fresh form with the new suggested amount.
            key={sale.balanceColones}
            sale={sale}
            paymentMethods={paymentMethods.data ?? []}
            onDirtyChange={onDirtyChange}
            onSaved={(outcome) => {
              setLastPayment(outcome);
              setShowForm(false);
            }}
          />
        ) : (
          <Button
            block
            variant="go"
            className={styles.block}
            onClick={() => {
              setShowForm(true);
              setLastPayment(null);
            }}
          >
            {RECEIVABLES_MESSAGES.again}
          </Button>
        ))}

      <PaymentPlanCard
        sale={sale}
        newPaymentId={lastPayment?.paymentId ?? null}
        showSummary={false}
      />

      {isOpen && canRemind && <ReminderCard sale={sale} />}
    </>
  );
}
