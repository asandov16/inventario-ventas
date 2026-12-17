import { Button } from '@/shared/ui/Button';

import { guideControls, useWelcomeBanner } from '../hooks/useGuides';
import { GUIDES_MESSAGES } from '../messages.es';
import styles from './Guides.module.css';

/**
 * First time on this phone: offers the welcome tour once. It sits in the page (it covers
 * nothing) and goes away for good whether the person starts the tour or not.
 */
export function WelcomeBanner() {
  const { isVisible, dismiss } = useWelcomeBanner();
  if (!isVisible) return null;
  return (
    <section className={styles.banner} aria-label={GUIDES_MESSAGES.welcomeBannerTitle}>
      <p className={styles.bannerTitle}>{GUIDES_MESSAGES.welcomeBannerTitle}</p>
      <p className={styles.muted}>{GUIDES_MESSAGES.welcomeBannerBody}</p>
      <div className={styles.bannerActions}>
        <Button
          variant="gold"
          onClick={() => {
            dismiss();
            guideControls.start('welcome');
          }}
        >
          {GUIDES_MESSAGES.welcomeBannerStart}
        </Button>
        <Button variant="light" onClick={dismiss}>
          {GUIDES_MESSAGES.welcomeBannerLater}
        </Button>
      </div>
      <p className={styles.muted}>{GUIDES_MESSAGES.welcomeBannerHint}</p>
    </section>
  );
}
