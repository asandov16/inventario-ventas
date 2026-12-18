import { useMemo, useState, type ReactNode } from 'react';

import { GUIDE_TARGETS } from '@/shared/domain/guideTargets';
import { formatDayLabel } from '@/shared/domain/dates';
import { formatColones } from '@/shared/domain/money';
import { useUrlSheet } from '@/shared/hooks/useUrlSheet';
import { Empty } from '@/shared/ui/Empty';
import { ErrorState, Loading } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { SearchInput } from '@/shared/ui/SearchInput';

import { filterCustomers } from '../domain/customerRecord';
import { useCustomersList } from '../hooks/useCustomerRecord';
import { CUSTOMERS_MESSAGES } from '../messages.es';
import styles from './CustomerRecord.module.css';
import { CUSTOMER_SHEET_PARAM } from './CustomerSheet';

const MESSAGES = CUSTOMERS_MESSAGES.list;

/** Historial → Clientes: every customer, most recent purchase first; tapping opens the record. */
export function CustomerList({ title, switcher }: { title: string; switcher?: ReactNode }) {
  const [search, setSearch] = useState('');
  const list = useCustomersList();
  const sheet = useUrlSheet(CUSTOMER_SHEET_PARAM);
  const customers = useMemo(() => filterCustomers(list.data ?? [], search), [list.data, search]);

  return (
    <>
      <PageTitle title={title} aside={list.data ? MESSAGES.count(customers.length) : undefined} />
      {switcher}
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder={MESSAGES.searchPlaceholder}
        label={MESSAGES.searchLabel}
      />
      {list.isPending ? (
        <Loading label={MESSAGES.loading} />
      ) : list.isError ? (
        <ErrorState
          message={list.error.message}
          onRetry={() => {
            void list.refetch();
          }}
        />
      ) : customers.length === 0 ? (
        <Empty title={search ? MESSAGES.noResultsTitle : MESSAGES.emptyTitle}>
          <p>{search ? MESSAGES.noResultsBody : MESSAGES.emptyBody}</p>
        </Empty>
      ) : (
        <ul className={styles.list} data-guide={GUIDE_TARGETS.customerList}>
          {customers.map((customer) => (
            <li key={customer.id}>
              <button
                type="button"
                className={styles.row}
                aria-label={MESSAGES.rowLabel(customer.name)}
                onClick={() => {
                  sheet.open(customer.id);
                }}
              >
                <span className={styles.main}>
                  <span className={styles.rowName}>{customer.name}</span>
                  <span className={styles.muted}>
                    {MESSAGES.rowMeta(
                      customer.purchases,
                      customer.lastPurchaseAt
                        ? formatDayLabel(new Date(customer.lastPurchaseAt))
                        : null,
                    )}
                  </span>
                </span>
                <span className={styles.end}>
                  <span className={styles.amount}>
                    {formatColones(customer.totalBoughtColones)}
                  </span>
                  {customer.balanceColones > 0 && (
                    <span className={styles.owes}>
                      {MESSAGES.owes(formatColones(customer.balanceColones))}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
