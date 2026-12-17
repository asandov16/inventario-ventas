import { cx } from './cx';
import { UI_MESSAGES } from './messages.es';
import styles from './StepHeader.module.css';

interface StepHeaderProps {
  number: number;
  /** The question of the step, e.g. "¿Quién compra?". */
  title: string;
  /** A short note beside the question, e.g. "Obligatorio en toda venta". */
  hint?: string | undefined;
  done?: boolean;
}

/** Numbered step of a form (prototype v3 .step): a green ✓ once it is complete. */
export function StepHeader({ number, title, hint, done = false }: StepHeaderProps) {
  return (
    <h3 className={styles.step}>
      <span className={cx(styles.badge, done && styles.done)}>
        {done ? (
          <>
            <span aria-hidden="true">✓</span>
            <span className={styles.srOnly}>{UI_MESSAGES.stepDone}</span>
          </>
        ) : (
          String(number)
        )}
      </span>
      <span>{title}</span>
      {hint !== undefined && <span className={styles.hint}>{hint}</span>}
    </h3>
  );
}
