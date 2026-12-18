import { formatColones } from '@/shared/domain/money';
import { GUIDE_TARGETS } from '@/shared/domain/guideTargets';

import { SALES_MESSAGES } from '../messages.es';
import styles from './Sell.module.css';

interface CartBarProps {
  units: number;
  totalColones: number;
  onClear: () => void;
  onCharge: () => void;
}

/** Sticky bar at the bottom of Vender: units, empty and "Cobrar · ₡X" (F4-T02, prototype v3). */
export function CartBar({ units, totalColones, onClear, onCharge }: CartBarProps) {
  return (
    <div className={styles.cartBar} data-guide={GUIDE_TARGETS.sellCart}>
      <div className={styles.cartInfo}>
        <p className={styles.cartUnits}>
          {SALES_MESSAGES.cartUnits(units)} ·{' '}
          <button
            type="button"
            className={styles.cartClear}
            aria-label={SALES_MESSAGES.clearCartLabel}
            onClick={onClear}
          >
            {SALES_MESSAGES.clearCart}
          </button>
        </p>
      </div>
      <button
        type="button"
        className={styles.chargeButton}
        onClick={onCharge}
        data-guide={GUIDE_TARGETS.sellCharge}
      >
        {SALES_MESSAGES.charge(formatColones(totalColones))}
      </button>
    </div>
  );
}
