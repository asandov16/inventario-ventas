import { useMemo, useState } from 'react';

import { useUrlSheet } from '@/shared/hooks/useUrlSheet';
import { Button } from '@/shared/ui/Button';
import { Empty } from '@/shared/ui/Empty';
import { ErrorState, Loading } from '@/shared/ui/ErrorState';
import { FilterChips } from '@/shared/ui/FilterChips';
import { PageTitle } from '@/shared/ui/PageTitle';
import { SearchInput } from '@/shared/ui/SearchInput';
import { GUIDE_TARGETS } from '@/shared/domain/guideTargets';

import { categoriesOf, filterCatalog } from '../domain/catalog';
import { useAddFromLink } from '../hooks/useAddFromLink';
import { useCart } from '../hooks/useCart';
import { useCatalog, usePaymentMethods } from '../hooks/useCatalog';
import { SALES_MESSAGES } from '../messages.es';
import { CartBar } from './CartBar';
import { CheckoutSheet } from './CheckoutSheet';
import { ProductCard } from './ProductCard';
import { JUST_REGISTERED_PARAM, SALE_SHEET_PARAM } from './SaleDetailSheet';
import styles from './Sell.module.css';

/** URL parameter of the checkout sheet: /vender?cobrar=1 (ADR-037). */
const CHECKOUT_SHEET_PARAM = 'cobrar';

/** Vender (CU-01, F4-T01 to T03): catalog, cart and the checkout sheet. */
export function SellSection() {
  const catalog = useCatalog();
  const paymentMethods = usePaymentMethods();
  const products = useMemo(() => catalog.data ?? [], [catalog.data]);
  const cart = useCart(products);
  useAddFromLink(products, cart);
  const checkoutSheet = useUrlSheet(CHECKOUT_SHEET_PARAM);

  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const categories = useMemo(() => categoriesOf(products), [products]);
  const visible = useMemo(
    () => filterCatalog(products, query, categoryId),
    [products, query, categoryId],
  );

  return (
    <>
      <PageTitle title={SALES_MESSAGES.title} aside={SALES_MESSAGES.subtitle} />

      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder={SALES_MESSAGES.searchPlaceholder}
        label={SALES_MESSAGES.searchLabel}
        guide={GUIDE_TARGETS.sellSearch}
      />
      {categories.length > 1 && (
        <FilterChips
          label={SALES_MESSAGES.categoriesLabel}
          chips={[{ id: null, name: SALES_MESSAGES.allCategories }, ...categories].map(
            (category) => ({
              key: category.id ?? 'all',
              label: category.name,
              selected: categoryId === category.id,
              onToggle: () => {
                setCategoryId(category.id);
              },
            }),
          )}
        />
      )}

      {catalog.isPending ? (
        <Loading label={SALES_MESSAGES.loadingCatalog} />
      ) : catalog.isError ? (
        <ErrorState
          onRetry={() => {
            void catalog.refetch();
          }}
        />
      ) : products.length === 0 ? (
        <Empty title={SALES_MESSAGES.noProductsTitle}>
          <p>{SALES_MESSAGES.noProductsBody}</p>
        </Empty>
      ) : visible.length === 0 ? (
        <Empty title={SALES_MESSAGES.noResultsTitle}>
          <Button
            variant="light"
            onClick={() => {
              setQuery('');
              setCategoryId(null);
            }}
          >
            {SALES_MESSAGES.clearFilters}
          </Button>
        </Empty>
      ) : (
        <div className={styles.grid} data-guide={GUIDE_TARGETS.sellCatalog}>
          {visible.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              inCart={cart.quantityOf(product.id)}
              onAdd={cart.add}
            />
          ))}
        </div>
      )}

      {cart.units > 0 && (
        <CartBar
          units={cart.units}
          totalColones={cart.totalColones}
          onClear={() => {
            cart.clear();
          }}
          onCharge={() => {
            checkoutSheet.open();
          }}
        />
      )}

      <CheckoutSheet
        open={checkoutSheet.isOpen}
        onClose={checkoutSheet.close}
        onSaved={(sale) => {
          // CU-01: the cart empties and the new sale opens in place of the checkout.
          cart.clear({ silent: true });
          // The shared sale sheet (rendered by the shell) shows the confirmation.
          checkoutSheet.switchTo(SALE_SHEET_PARAM, sale.id, { [JUST_REGISTERED_PARAM]: '1' });
        }}
        cart={cart}
        paymentMethods={paymentMethods.data ?? []}
      />
    </>
  );
}
