import { GUIDE_TARGETS, type GuideTarget } from '@/shared/domain/guideTargets';

/** One step: where it happens, what it points at and what it says. */
export interface GuideStep {
  /** Section the step happens in (visible route), or null to stay where the person is. */
  path: string | null;
  /** Element to highlight, or null for a card in the middle of the screen. */
  target: GuideTarget | null;
  title: string;
  body: string;
}

export interface Guide {
  id: GuideId;
  title: string;
  summary: string;
  /** Who sees the guide: only people who can do what it teaches. */
  permission: string | null;
  steps: GuideStep[];
}

export type GuideId =
  | 'welcome'
  | 'sellCash'
  | 'sellInstallments'
  | 'payment'
  | 'restock'
  | 'voidSale'
  | 'customerRecord'
  | 'editCustomer'
  | 'legacyBalance';

/** The words of a guide (from messages.es.ts), one entry per step. */
export interface GuideText {
  title: string;
  summary: string;
  steps: readonly { title: string; body: string }[];
}

interface StepPlace {
  path: string | null;
  target: GuideTarget | null;
}

const T = GUIDE_TARGETS;
const SELL = '/vender';
const HISTORY = '/historial';
const RECEIVABLES = '/por-cobrar';
const INVENTORY = '/inventario';
const PROFILE = '/perfil';

/** Where each step happens, in the same order as its text in messages.es.ts. */
const PLACES: Record<GuideId, { permission: string | null; steps: StepPlace[] }> = {
  welcome: {
    permission: null,
    steps: [
      { path: '/', target: null },
      { path: null, target: T.tabHome },
      { path: null, target: T.tabSell },
      { path: null, target: T.tabHistory },
      { path: null, target: T.tabReceivables },
      { path: null, target: T.tabInventory },
      { path: null, target: T.tabProfile },
      { path: null, target: T.help },
    ],
  },
  sellCash: {
    permission: 'sales.create',
    steps: [
      { path: null, target: T.tabSell },
      { path: SELL, target: T.sellSearch },
      { path: SELL, target: T.sellCatalog },
      { path: SELL, target: T.sellCart },
      { path: SELL, target: null },
    ],
  },
  sellInstallments: {
    permission: 'sales.create',
    steps: [
      { path: null, target: T.tabSell },
      { path: SELL, target: T.sellCatalog },
      { path: SELL, target: null },
      { path: SELL, target: null },
      { path: null, target: T.tabReceivables },
    ],
  },
  payment: {
    permission: 'payments.create',
    steps: [
      { path: null, target: T.tabReceivables },
      { path: RECEIVABLES, target: T.receivablesList },
      { path: RECEIVABLES, target: null },
      { path: RECEIVABLES, target: null },
    ],
  },
  restock: {
    permission: 'inventory.restock',
    steps: [
      { path: null, target: T.tabInventory },
      { path: INVENTORY, target: T.inventoryTabs },
      { path: INVENTORY, target: null },
    ],
  },
  voidSale: {
    permission: 'sales.void',
    steps: [
      { path: null, target: T.tabHistory },
      { path: HISTORY, target: T.historyList },
      { path: HISTORY, target: null },
    ],
  },
  customerRecord: {
    permission: 'sales.read',
    steps: [
      { path: null, target: T.tabHistory },
      { path: HISTORY, target: T.historyViews },
      { path: HISTORY, target: null },
    ],
  },
  editCustomer: {
    permission: 'customers.edit',
    steps: [
      { path: null, target: T.tabHistory },
      { path: HISTORY, target: T.historyViews },
      { path: HISTORY, target: null },
    ],
  },
  legacyBalance: {
    permission: 'legacy_balances.import',
    steps: [
      { path: null, target: T.tabProfile },
      { path: PROFILE, target: T.profileTabs },
      { path: PROFILE, target: null },
    ],
  },
};

/** The order guides are listed in "¿Cómo se hace?". */
export const GUIDE_ORDER: readonly GuideId[] = [
  'welcome',
  'sellCash',
  'sellInstallments',
  'payment',
  'customerRecord',
  'editCustomer',
  'restock',
  'voidSale',
  'legacyBalance',
];

/** A guide with its text joined to its places. Throws if the two lists drift apart. */
export function buildGuide(id: GuideId, text: GuideText): Guide {
  const places = PLACES[id];
  if (text.steps.length !== places.steps.length) {
    throw new Error(
      `Guide ${id}: ${String(text.steps.length)} texts for ${String(places.steps.length)} steps`,
    );
  }
  return {
    id,
    title: text.title,
    summary: text.summary,
    permission: places.permission,
    steps: places.steps.map((place, index) => ({
      ...place,
      title: text.steps[index]?.title ?? '',
      body: text.steps[index]?.body ?? '',
    })),
  };
}

/** Guides this person can follow: those without a permission, or whose permission they have. */
export function guidesFor(
  hasPermission: (code: string) => boolean,
  textOf: (id: GuideId) => GuideText,
): Guide[] {
  return GUIDE_ORDER.map((id) => buildGuide(id, textOf(id))).filter(
    (guide) => guide.permission === null || hasPermission(guide.permission),
  );
}
