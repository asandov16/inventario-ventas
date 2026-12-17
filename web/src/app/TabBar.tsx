import { cx } from '@/shared/ui/cx';

import { APP_MESSAGES } from './messages.es';
import type { Section, SectionId } from './sections';
import styles from './TabBar.module.css';

interface TabBarProps {
  activeIndex: number;
  sections: readonly Section[];
  onSelect: (index: number) => void;
  /** Red counters (RF-UX-04): overdue sales, low stock. Zero or missing hides the dot. */
  badges?: Partial<Record<SectionId, number>>;
}

/**
 * Floating pill bar (Interface v2, ADR-048): at the bottom on phones, at the top from 900 px.
 * The active section's icon sits in a deep-purple circle (RF-UX-01, 03, 04).
 */
export function TabBar({ activeIndex, sections, onSelect, badges = {} }: TabBarProps) {
  return (
    <nav className={styles.tabs} aria-label={APP_MESSAGES.sectionsNavLabel}>
      {sections.map((section, index) => {
        const badge = badges[section.id] ?? 0;
        const isActive = index === activeIndex;
        return (
          <button
            key={section.id}
            type="button"
            className={cx(styles.tab, isActive && styles.active)}
            aria-current={isActive ? 'page' : undefined}
            data-guide={`tab-${section.id}`}
            onClick={() => {
              onSelect(index);
            }}
          >
            <span className={styles.icon}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {section.icon}
              </svg>
            </span>
            <span>{section.label}</span>
            {badge > 0 && (
              <b className={styles.badge} aria-label={APP_MESSAGES.pendingCount(badge)}>
                {badge}
              </b>
            )}
          </button>
        );
      })}
    </nav>
  );
}
