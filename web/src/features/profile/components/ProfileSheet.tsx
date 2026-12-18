import { useContext } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { GUIDES_SHEET_PARAM } from '@/features/guides';
import { initialOf, SESSION_MESSAGES, useCurrentProfile, useSignOut } from '@/features/session';
import { GUIDE_TARGETS } from '@/shared/domain/guideTargets';
import { formatColones } from '@/shared/domain/money';
import { PermissionsContext } from '@/shared/hooks/permissionsContext';
import { useUrlSheet } from '@/shared/hooks/useUrlSheet';
import { Button } from '@/shared/ui/Button';
import { IconTile, type IconTileTone } from '@/shared/ui/IconTile';
import { Sheet } from '@/shared/ui/Sheet';
import { StatTile } from '@/shared/ui/StatTile';

import { profileMenu, profileViewFromParam, type ProfileView } from '../domain/profileMenu';
import { useMySales } from '../hooks/useProfile';
import { PROFILE_MESSAGES } from '../messages.es';
import { AboutPanel, PasswordForm, PermissionsPanel, PrivacyPanel } from './AccountPanel';
import { BusinessPanel } from './BusinessPanel';
import { DataPanel } from './DataPanel';
import styles from './ProfileSheet.module.css';
import { UsersPanel } from './UsersPanel';

/** URL parameter of Perfil: ?perfil=1 for the list, ?perfil=<view> for one panel (ADR-044). */
export const PROFILE_SHEET_PARAM = 'perfil';

const M = PROFILE_MESSAGES.sheet;

const ICONS: Record<ProfileView, { icon: string; tone: IconTileTone }> = {
  permisos: { icon: '✓', tone: 'ok' },
  contrasena: { icon: '🔒', tone: 'brand' },
  privacidad: { icon: '🛡', tone: 'brand' },
  guias: { icon: '✨', tone: 'gold' },
  negocio: { icon: '🏪', tone: 'brand' },
  datos: { icon: '⬇', tone: 'brand' },
  usuarios: { icon: '👥', tone: 'brand' },
  acerca: { icon: 'i', tone: 'muted' },
};

/** History state of a panel opened from the Perfil list: back steps to the list. */
interface PanelState {
  sheetOpenedInApp: true;
  profilePanelFromList: true;
}

function isPanelFromList(state: unknown): boolean {
  return typeof state === 'object' && state !== null && 'profilePanelFromList' in state;
}

/**
 * Perfil (CU-14, CU-15) as a sheet opened from the avatar (Interface v2, ADR-044). The list
 * shows who I am and my sales; each row opens its panel in the same sheet, and Atrás or the
 * phone's back returns to the list.
 */
export function ProfileSheet() {
  const sheet = useUrlSheet(PROFILE_SHEET_PARAM);
  const location = useLocation();
  const navigate = useNavigate();
  const permissions = useContext(PermissionsContext);
  const menu = profileMenu((code) => permissions.has(code));
  const view = profileViewFromParam(sheet.value, menu);

  const fromList = isPanelFromList(location.state);

  // Atrás (and the phone's back) returns to the list; Cerrar and Escape close Perfil.
  const backToList = () => {
    if (fromList) void navigate(-1);
    else sheet.switchTo(PROFILE_SHEET_PARAM, '1');
  };
  const closeProfile = () => {
    if (fromList) void navigate(-2);
    else sheet.close();
  };

  const openRow = (row: ProfileView) => {
    if (row === 'guias') {
      sheet.switchTo(GUIDES_SHEET_PARAM, '1');
      return;
    }
    const next = new URLSearchParams(location.search);
    next.set(PROFILE_SHEET_PARAM, row);
    void navigate(
      { pathname: location.pathname, search: `?${next.toString()}` },
      { state: { sheetOpenedInApp: true, profilePanelFromList: true } satisfies PanelState },
    );
  };

  return (
    <Sheet
      open={view !== null}
      title={view === null || view === 'list' ? PROFILE_MESSAGES.title : M.rows[view].title}
      onClose={closeProfile}
    >
      {view === 'list' ? (
        <ProfileList menu={menu} onOpen={openRow} />
      ) : view === null ? null : (
        <>
          <Button variant="ghost" className={styles.back} onClick={backToList}>
            ‹ {M.back}
          </Button>
          <ProfilePanel view={view} />
        </>
      )}
    </Sheet>
  );
}

function ProfileList({
  menu,
  onOpen,
}: {
  menu: ReturnType<typeof profileMenu>;
  onOpen: (row: ProfileView) => void;
}) {
  const profile = useCurrentProfile();
  const signOut = useSignOut();
  const mySales = useMySales(profile.userId);

  return (
    <>
      <section className={styles.identity} aria-label={profile.fullName}>
        <span className={styles.initial} aria-hidden="true">
          {initialOf(profile.fullName)}
        </span>
        <div>
          <p className={styles.name}>{profile.fullName}</p>
          <span className={styles.role}>{profile.roleName}</span>
          <p className={styles.business}>{profile.business.name}</p>
        </div>
      </section>

      {mySales.data && (
        <div className={styles.tiles}>
          <StatTile label={PROFILE_MESSAGES.mySales} value={mySales.data.count} />
          <StatTile
            label={PROFILE_MESSAGES.mySalesAmount}
            value={formatColones(mySales.data.totalColones)}
            tone="gold"
          />
        </div>
      )}

      <RowList title={M.accountTitle} rows={menu.account} onOpen={onOpen} />
      {menu.business.length > 0 && (
        <RowList title={M.businessTitle} badge={M.adminOnly} rows={menu.business} onOpen={onOpen} />
      )}
      <RowList rows={['acerca']} onOpen={onOpen} />

      <Button
        variant="danger"
        size="lg"
        block
        className={styles.signOut}
        onClick={() => void signOut()}
      >
        {SESSION_MESSAGES.signOut}
      </Button>
    </>
  );
}

function RowList({
  title,
  badge,
  rows,
  onOpen,
}: {
  title?: string;
  badge?: string;
  rows: readonly ProfileView[];
  onOpen: (row: ProfileView) => void;
}) {
  return (
    <section className={styles.group} aria-label={title}>
      {title !== undefined && (
        <h3 className={styles.groupTitle}>
          {title}
          {badge !== undefined && <span className={styles.badge}>{badge}</span>}
        </h3>
      )}
      <ul className={styles.list}>
        {rows.map((row) => (
          <li key={row}>
            <button
              type="button"
              className={styles.row}
              aria-label={M.open(M.rows[row].title)}
              data-guide={row === 'datos' ? GUIDE_TARGETS.profileData : undefined}
              onClick={() => {
                onOpen(row);
              }}
            >
              <IconTile tone={ICONS[row].tone}>{ICONS[row].icon}</IconTile>
              <span className={styles.rowText}>
                <span className={styles.rowTitle}>{M.rows[row].title}</span>
                <span className={styles.rowHint}>{M.rows[row].hint}</span>
              </span>
              <span className={styles.chevron} aria-hidden="true">
                ›
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProfilePanel({ view }: { view: ProfileView }) {
  switch (view) {
    // Guías opens its own sheet; it never renders here.
    case 'guias':
      return null;
    case 'permisos':
      return <PermissionsPanel />;
    case 'contrasena':
      return <PasswordForm />;
    case 'privacidad':
      return <PrivacyPanel />;
    case 'negocio':
      return <BusinessPanel />;
    case 'datos':
      return <DataPanel />;
    case 'usuarios':
      return <UsersPanel />;
    case 'acerca':
      return <AboutPanel />;
  }
}
