import type { ComponentType, ReactNode } from 'react';

import { HistorySection } from '@/features/history';
import { HomeSection } from '@/features/home';
import { InventorySection } from '@/features/inventory';
import { ReceivablesSection } from '@/features/receivables';
import { SellSection } from '@/features/sales';

import { APP_MESSAGES } from './messages.es';

/**
 * The five sections of the app (Interface v2, ADR-044: Perfil opens from the avatar), in Track order (RF-UX-01). Paths are the
 * visible Spanish routes; ids are the English names used in code.
 */
export type SectionId = 'home' | 'sell' | 'history' | 'receivables' | 'inventory';

export interface Section {
  id: SectionId;
  path: string;
  label: string;
  icon: ReactNode;
  Component: ComponentType;
}

export const SECTIONS: readonly Section[] = [
  {
    id: 'home',
    path: '/',
    label: APP_MESSAGES.sections.home,
    icon: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
    Component: HomeSection,
  },
  {
    id: 'sell',
    path: '/vender',
    label: APP_MESSAGES.sections.sell,
    icon: (
      <>
        <path d="M5 8h14l-1 12H6L5 8z" />
        <path d="M9 8a3 3 0 0 1 6 0" />
        <path d="M12 12v5M9.5 14.5h5" />
      </>
    ),
    Component: SellSection,
  },
  {
    id: 'history',
    path: '/historial',
    label: APP_MESSAGES.sections.history,
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    Component: HistorySection,
  },
  {
    id: 'receivables',
    path: '/por-cobrar',
    label: APP_MESSAGES.sections.receivables,
    icon: (
      <>
        <rect x="3" y="6" width="18" height="13" rx="2" />
        <path d="M3 10h18M16 15h2" />
      </>
    ),
    Component: ReceivablesSection,
  },
  {
    id: 'inventory',
    path: '/inventario',
    label: APP_MESSAGES.sections.inventory,
    icon: (
      <>
        <path d="M3 7l9-4 9 4-9 4-9-4z" />
        <path d="M3 7v10l9 4 9-4V7M12 11v10" />
      </>
    ),
    Component: InventorySection,
  },
];

/** Index of the section for a path; unknown paths fall back to Inicio. */
export function sectionIndexForPath(pathname: string): number {
  const normalized = pathname !== '/' ? pathname.replace(/\/+$/, '') : pathname;
  const index = SECTIONS.findIndex((section) => section.path === normalized);
  return index === -1 ? 0 : index;
}

/** Old Perfil address (links, installed shortcuts): Inicio with the Perfil sheet (ADR-044). */
export const PROFILE_PATH = '/perfil';

/** Where an old /perfil address goes now, or null when the path needs no redirect. */
export function legacyProfileRedirect(pathname: string): string | null {
  const normalized = pathname !== '/' ? pathname.replace(/\/+$/, '') : pathname;
  return normalized === PROFILE_PATH ? '/?perfil=1' : null;
}

/** Old account address (?cuenta=<sale id>): the account is now the sale sheet (ADR-045). */
export const LEGACY_ACCOUNT_PARAM = 'cuenta';

/**
 * The search string an old ?cuenta=<id> link becomes (?venta=<id>, other
 * parameters kept), or null when there is nothing to rewrite.
 */
export function legacyAccountRedirect(search: string, saleParam: string): string | null {
  const params = new URLSearchParams(search);
  const saleId = params.get(LEGACY_ACCOUNT_PARAM);
  if (saleId === null) return null;
  params.delete(LEGACY_ACCOUNT_PARAM);
  params.set(saleParam, saleId);
  return `?${params.toString()}`;
}
