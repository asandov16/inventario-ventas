import { ChoiceGroup } from '@/shared/ui/ChoiceGroup';

import { useSuppliers } from '../hooks/useStockWrites';
import { INVENTORY_MESSAGES } from '../messages.es';

const NONE = '';

interface SupplierChoiceProps {
  value: string | null;
  onChange: (supplierId: string | null) => void;
  /** The product's current supplier, kept visible even if it was deactivated since. */
  current?: { id: string; name: string } | null | undefined;
}

/**
 * Who supplies the product (a brand or distributor), from the list in Perfil → Negocio.
 * Optional: "Sin proveedor" leaves it empty. Hidden while the list is empty.
 */
export function SupplierChoice({ value, onChange, current = null }: SupplierChoiceProps) {
  const suppliers = useSuppliers();
  const list = suppliers.data ?? [];
  const choices = [
    ...list,
    ...(current && !list.some((supplier) => supplier.id === current.id) ? [current] : []),
  ];
  if (choices.length === 0) return null;

  return (
    <ChoiceGroup<string>
      label={INVENTORY_MESSAGES.supplierLabel}
      labelHint={INVENTORY_MESSAGES.supplierHint}
      value={value ?? NONE}
      onChange={(next) => {
        onChange(next === NONE ? null : next);
      }}
      choices={[
        ...choices.map((supplier) => ({ value: supplier.id, label: supplier.name })),
        { value: NONE, label: INVENTORY_MESSAGES.noSupplier },
      ]}
    />
  );
}
