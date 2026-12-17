import { useMemo, useState } from 'react';

import { usePermission } from '@/shared/hooks/usePermission';
import { useUrlSheet } from '@/shared/hooks/useUrlSheet';
import { formatColones } from '@/shared/domain/money';
import { Button } from '@/shared/ui/Button';
import { Empty } from '@/shared/ui/Empty';
import { ErrorState, Loading } from '@/shared/ui/ErrorState';
import { FilterChips } from '@/shared/ui/FilterChips';
import { PageTitle } from '@/shared/ui/PageTitle';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Segmented } from '@/shared/ui/Segmented';
import { GUIDE_TARGETS } from '@/shared/domain/guideTargets';

import { categoriesOf, filterInventory, stockCounts } from '../domain/inventory';
import { useInventory, useInventorySummary } from '../hooks/useInventory';
import { INVENTORY_MESSAGES } from '../messages.es';
import { AddStockPanel } from './AddStockPanel';
import styles from './Inventory.module.css';
import { ProductRow } from './ProductRow';
import { ProductSheet } from './ProductSheet';

/** URL parameter of the product detail sheet: /inventario?producto=<id> (ADR-037). */
const PRODUCT_SHEET_PARAM = 'producto';

type Tab = 'list' | 'add';

/**
 * Inventario (CU-08 to CU-11): "Inventario actual" with totals, search, filters
 * and the list; "Agregar stock" only for inventory.restock (a seller never sees it).
 */
export function InventorySection() {
  const inventory = useInventory();
  const summary = useInventorySummary();
  const canSeeCosts = usePermission('costs.read');
  const productSheet = useUrlSheet(PRODUCT_SHEET_PARAM);

  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [lowOnly, setLowOnly] = useState(false);
  const canRestock = usePermission('inventory.restock');
  const [tab, setTab] = useState<Tab>('list');
  const [restockRequest, setRestockRequest] = useState<{
    count: number;
    productId: string | null;
  }>({ count: 0, productId: null });

  const products = useMemo(() => inventory.data ?? [], [inventory.data]);
  const categories = useMemo(() => categoriesOf(products), [products]);
  const counts = useMemo(() => stockCounts(products), [products]);
  const visible = useMemo(
    () => filterInventory(products, { query, categoryId, lowOnly }),
    [products, query, categoryId, lowOnly],
  );

  const clearFilters = () => {
    setQuery('');
    setCategoryId(null);
    setLowOnly(false);
  };

  return (
    <>
      <PageTitle
        title={INVENTORY_MESSAGES.title}
        aside={
          inventory.data
            ? INVENTORY_MESSAGES.headerCount(products.length, counts.low + counts.out)
            : undefined
        }
      />

      {canRestock && (
        <Segmented<Tab>
          guide={GUIDE_TARGETS.inventoryTabs}
          label={INVENTORY_MESSAGES.tabsLabel}
          value={tab}
          onChange={setTab}
          segments={[
            { value: 'list', label: INVENTORY_MESSAGES.tabList },
            { value: 'add', label: INVENTORY_MESSAGES.tabAdd },
          ]}
        />
      )}

      {tab === 'add' && canRestock ? (
        <AddStockPanel
          key={restockRequest.count}
          products={products}
          initialProductId={restockRequest.productId}
          onViewProduct={(productId) => {
            productSheet.open(productId);
          }}
        />
      ) : (
        <>
          {summary.data && (
            <section className={styles.stockCard} aria-label={INVENTORY_MESSAGES.units}>
              <p className={styles.stockLabel}>{INVENTORY_MESSAGES.units}</p>
              <p className={styles.stockUnits}>{summary.data.units}</p>
              <div
                className={styles.stockBar}
                role="img"
                aria-label={INVENTORY_MESSAGES.stockBarLabel(counts.ok, counts.low, counts.out)}
              >
                {(['ok', 'low', 'out'] as const).map(
                  (status) =>
                    counts[status] > 0 && (
                      <i
                        key={status}
                        className={styles[`stock_${status}`]}
                        style={{ flexGrow: counts[status] }}
                      />
                    ),
                )}
              </div>
              <ul className={styles.stockLegend} aria-hidden="true">
                {(['ok', 'low', 'out'] as const).map((status) => (
                  <li key={status} className={styles[`legend_${status}`]}>
                    {INVENTORY_MESSAGES.stockLegend(counts.ok, counts.low, counts.out)[status]}
                  </li>
                ))}
              </ul>
              <p className={styles.valueLine}>
                <span>{INVENTORY_MESSAGES.valueAtPrice}</span>
                <strong>{formatColones(summary.data.valueAtPriceColones)}</strong>
              </p>
              {canSeeCosts && summary.data.valueAtCostColones !== null && (
                <p className={styles.valueLine}>
                  <span>{INVENTORY_MESSAGES.valueAtCost}</span>
                  <strong>{formatColones(summary.data.valueAtCostColones)}</strong>
                </p>
              )}
            </section>
          )}

          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={INVENTORY_MESSAGES.searchPlaceholder}
            label={INVENTORY_MESSAGES.searchLabel}
          />
          <FilterChips
            label={INVENTORY_MESSAGES.filtersLabel}
            chips={[
              ...[{ id: null, name: INVENTORY_MESSAGES.allCategories }, ...categories].map(
                (category) => ({
                  key: category.id ?? 'all',
                  label: category.name,
                  selected: categoryId === category.id,
                  onToggle: () => {
                    setCategoryId(category.id);
                  },
                }),
              ),
              {
                key: 'low',
                label: INVENTORY_MESSAGES.lowStockChip,
                selected: lowOnly,
                onToggle: () => {
                  setLowOnly((current) => !current);
                },
              },
            ]}
          />

          {inventory.isPending ? (
            <Loading label={INVENTORY_MESSAGES.loading} />
          ) : inventory.isError ? (
            <ErrorState
              onRetry={() => {
                void inventory.refetch();
              }}
            />
          ) : products.length === 0 ? (
            <Empty title={INVENTORY_MESSAGES.noProductsTitle}>
              <p>{INVENTORY_MESSAGES.noProductsBody}</p>
            </Empty>
          ) : visible.length === 0 ? (
            <Empty title={INVENTORY_MESSAGES.noResultsTitle}>
              <p>{INVENTORY_MESSAGES.noResultsBody}</p>
              <Button variant="ghost" onClick={clearFilters}>
                {INVENTORY_MESSAGES.clearFilters}
              </Button>
            </Empty>
          ) : (
            <ul className={styles.list}>
              {visible.map((product) => (
                <li key={product.id}>
                  <ProductRow
                    product={product}
                    onOpen={() => {
                      productSheet.open(product.id);
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <ProductSheet
        productId={productSheet.value}
        onClose={productSheet.close}
        onRestock={(productId) => {
          productSheet.close();
          setRestockRequest(({ count }) => ({ count: count + 1, productId }));
          setTab('add');
        }}
      />
    </>
  );
}
