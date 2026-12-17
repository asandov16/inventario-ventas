import { useContext } from 'react';

import { PermissionsContext } from '@/shared/hooks/permissionsContext';
import { useUrlSheet } from '@/shared/hooks/useUrlSheet';
import { Sheet } from '@/shared/ui/Sheet';

import type { GuideId } from '../domain/guides';
import { availableGuides, guideControls } from '../hooks/useGuides';
import { GUIDES_MESSAGES } from '../messages.es';
import styles from './Guides.module.css';

/** URL parameter of the guides list: ?ayuda=1 (the phone's back closes it). */
export const GUIDES_SHEET_PARAM = 'ayuda';

/** "¿Cómo se hace?": the guides this person can follow, opened from the ? button. */
export function GuidesSheet() {
  const sheet = useUrlSheet(GUIDES_SHEET_PARAM);
  const permissions = useContext(PermissionsContext);
  const guides = availableGuides((code) => permissions.has(code));

  const start = (id: GuideId) => {
    // The overlay waits until the sheet has closed before moving to the first step.
    guideControls.start(id);
    sheet.close();
  };

  return (
    <Sheet open={sheet.isOpen} title={GUIDES_MESSAGES.sheetTitle} onClose={sheet.close}>
      <p className={styles.intro}>{GUIDES_MESSAGES.sheetIntro}</p>
      <ul className={styles.list}>
        {guides.map((guide) => (
          <li key={guide.id}>
            <button
              type="button"
              className={styles.row}
              onClick={() => {
                start(guide.id);
              }}
            >
              <span className={styles.main}>
                <span className={styles.name}>{guide.title}</span>
                <span className={styles.muted}>{guide.summary}</span>
              </span>
              <span className={styles.muted}>{GUIDES_MESSAGES.stepsCount(guide.steps.length)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
