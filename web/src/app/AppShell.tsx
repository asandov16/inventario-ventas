import { useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { CustomerSheet } from '@/features/customers';
import { GUIDES_SHEET_PARAM, GuideOverlay, GuidesSheet, WelcomeBanner } from '@/features/guides';
import { useBadgeCounts } from '@/features/home';
import { PROFILE_SHEET_PARAM, ProfileSheet } from '@/features/profile';
import { SaleAccount } from '@/features/receivables';
import { SALE_SHEET_PARAM, SaleDetailSheet } from '@/features/sales';
import { useCurrentProfile } from '@/features/session';
import { usePermission } from '@/shared/hooks/usePermission';
import { useRealtimeSync } from '@/shared/hooks/useRealtimeSync';
import { useUrlSheet } from '@/shared/hooks/useUrlSheet';
import { cx } from '@/shared/ui/cx';

import styles from './AppShell.module.css';
import { Header } from './Header';
import { APP_MESSAGES } from './messages.es';
import {
  legacyAccountRedirect,
  legacyProfileRedirect,
  SECTIONS,
  sectionIndexForPath,
} from './sections';
import { OfflineBanner } from './StatusBanners';
import { SwipeHint } from './SwipeHint';
import { TabBar } from './TabBar';
import { Track } from './Track';

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName))
  );
}

function isModalOpen(): boolean {
  return document.querySelector('[aria-modal="true"]') !== null;
}

/** Header + swipeable Track of the five sections + TabBar (RF-UX-01 to 04). */
export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const activeIndex = sectionIndexForPath(location.pathname);
  const activeSection = SECTIONS[activeIndex] ?? SECTIONS[0];
  const profile = useCurrentProfile();
  const guidesSheet = useUrlSheet(GUIDES_SHEET_PARAM);
  const profileSheet = useUrlSheet(PROFILE_SHEET_PARAM);
  // Other phones' changes refresh this one (RNF-04, F7-T06).
  useRealtimeSync(profile.business.id);
  // Red counters of the tab bar (RF-UX-04, F7-T05).
  const canReadDashboard = usePermission('dashboard.read');
  const badgeCounts = useBadgeCounts(canReadDashboard);
  const badges = {
    receivables: badgeCounts.data?.overdueAccounts ?? 0,
    inventory: badgeCounts.data?.stockAlerts ?? 0,
  };

  // Old /perfil addresses open Inicio with the Perfil sheet (ADR-044); replace, so back works.
  useEffect(() => {
    const target = legacyProfileRedirect(location.pathname);
    if (target) void navigate(target, { replace: true });
  }, [location.pathname, navigate]);

  // Old ?cuenta=<id> links open the sale sheet, now also the account (ADR-045).
  useEffect(() => {
    const search = legacyAccountRedirect(location.search, SALE_SHEET_PARAM);
    if (search) void navigate({ pathname: location.pathname, search }, { replace: true });
  }, [location.pathname, location.search, navigate]);

  // Changing section replaces the history entry: "back" closes sheets or
  // leaves the app instead of walking through every section visited.
  const goTo = useCallback(
    (index: number) => {
      const target = SECTIONS[Math.max(0, Math.min(SECTIONS.length - 1, index))];
      if (target && target.path !== location.pathname) {
        void navigate(target.path, { replace: true });
      }
    },
    [location.pathname, navigate],
  );

  // Desktop: arrow keys move between sections, except while typing or in a sheet/dialog.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || isTypingTarget(event.target) || isModalOpen()) return;
      if (event.key === 'ArrowRight') goTo(activeIndex + 1);
      if (event.key === 'ArrowLeft') goTo(activeIndex - 1);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, goTo]);

  return (
    <div className={styles.app}>
      <Header
        sectionLabel={activeSection?.label ?? ''}
        onOpenProfile={() => {
          profileSheet.open();
        }}
        onOpenHelp={() => {
          guidesSheet.open();
        }}
      />
      <OfflineBanner />
      <WelcomeBanner />
      <Track activeIndex={activeIndex} sections={SECTIONS} onSwipe={goTo} />
      <TabBar activeIndex={activeIndex} sections={SECTIONS} onSelect={goTo} badges={badges} />
      <SwipeHint />
      <SaleDetailSheet accountSection={SaleAccount} />
      <CustomerSheet />
      <ProfileSheet />
      <GuidesSheet />
      <GuideOverlay />
      <button
        type="button"
        className={cx(styles.navButton, styles.navPrevious)}
        aria-label={APP_MESSAGES.previousSection}
        disabled={activeIndex === 0}
        onClick={() => {
          goTo(activeIndex - 1);
        }}
      >
        ‹
      </button>
      <button
        type="button"
        className={cx(styles.navButton, styles.navNext)}
        aria-label={APP_MESSAGES.nextSection}
        disabled={activeIndex === SECTIONS.length - 1}
        onClick={() => {
          goTo(activeIndex + 1);
        }}
      >
        ›
      </button>
    </div>
  );
}
