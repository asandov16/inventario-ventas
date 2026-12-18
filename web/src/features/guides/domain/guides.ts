import { GUIDE_TARGETS, type GuideTarget } from '@/shared/domain/guideTargets';

/**
 * How a step moves on (ADR-047, RF-GUI-02):
 * - look: the person reads and taps Siguiente;
 * - tap: it moves on when the person taps the highlighted element;
 * - reach: it moves on when `until` appears on screen (e.g. a customer is chosen).
 */
export type StepKind = 'look' | 'tap' | 'reach';

/** One step: where it happens, what it points at, how it moves on and what it says. */
export interface GuideStep {
  /** Section the step happens in (visible route), or null to stay where the person is. */
  path: string | null;
  /** Element to highlight, or null for a card in the middle of the screen. */
  target: GuideTarget | null;
  kind: StepKind;
  /** A zone where taps work during the step (e.g. the open sheet). */
  allow: GuideTarget | null;
  /** For reach steps: the element whose appearance moves the guide on. */
  until: GuideTarget | null;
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
  kind?: StepKind;
  allow?: GuideTarget;
  until?: GuideTarget;
}

/** Where a tap landed during a step. */
export interface TapPlace {
  inCard: boolean;
  inTarget: boolean;
  inAllowed: boolean;
}

/**
 * What a tap does during a step (RF-GUI-02/03): the card always works; the highlighted
 * element works on tap and reach steps (a tap step then moves on); the allowed zone
 * works; anything else is blocked and the card shakes.
 */
export function tapOutcome(kind: StepKind, where: TapPlace): 'pass' | 'pass-and-advance' | 'block' {
  if (where.inCard) return 'pass';
  if (where.inTarget && kind === 'tap') return 'pass-and-advance';
  if (where.inTarget && kind === 'reach') return 'pass';
  if (where.inAllowed) return 'pass';
  return 'block';
}

const T = GUIDE_TARGETS;
const SELL = '/vender';
const HISTORY = '/historial';
const RECEIVABLES = '/por-cobrar';
const INVENTORY = '/inventario';

/** Where each step happens, in the same order as its text in messages.es.ts. */
// The last step of each guide allows a tap on its save button: the button does nothing
// in practice and the card says why (RF-GUI-04).
const PLACES: Record<GuideId, { permission: string | null; steps: StepPlace[] }> = {
  welcome: {
    permission: null,
    steps: [
      { path: '/', target: null },
      { path: '/', target: T.homePeriod },
      { path: null, target: T.tabSell },
      { path: null, target: T.tabHistory },
      { path: null, target: T.tabReceivables },
      { path: null, target: T.tabInventory },
      { path: null, target: T.avatar },
      { path: null, target: T.help },
    ],
  },
  sellCash: {
    permission: 'sales.create',
    steps: [
      { path: null, target: T.tabSell, kind: 'tap' },
      { path: SELL, target: T.sellCatalog, kind: 'tap' },
      { path: SELL, target: T.sellCharge, kind: 'tap' },
      {
        path: null,
        target: T.checkoutCustomer,
        kind: 'reach',
        allow: T.checkoutSheet,
        until: T.checkoutCustomerDone,
      },
      { path: null, target: T.checkoutPayType, allow: T.checkoutSheet },
      { path: null, target: T.checkoutRegister, allow: T.checkoutRegister },
    ],
  },
  sellInstallments: {
    permission: 'sales.create',
    steps: [
      { path: null, target: T.tabSell, kind: 'tap' },
      { path: SELL, target: T.sellCatalog, kind: 'tap' },
      { path: SELL, target: T.sellCharge, kind: 'tap' },
      {
        path: null,
        target: T.checkoutCustomer,
        kind: 'reach',
        allow: T.checkoutSheet,
        until: T.checkoutCustomerDone,
      },
      {
        path: null,
        target: T.checkoutPayType,
        kind: 'reach',
        allow: T.checkoutSheet,
        until: T.checkoutPlan,
      },
      { path: null, target: T.checkoutPlan, allow: T.checkoutSheet },
      { path: null, target: T.checkoutRegister, allow: T.checkoutRegister },
    ],
  },
  payment: {
    permission: 'payments.create',
    steps: [
      { path: null, target: T.tabReceivables, kind: 'tap' },
      { path: RECEIVABLES, target: T.receivablesList, kind: 'tap' },
      { path: null, target: T.salePayForm, allow: T.saleSheet },
      { path: null, target: T.saleReminder, allow: T.saleSheet },
      { path: null, target: T.salePaySave, allow: T.salePaySave },
    ],
  },
  restock: {
    permission: 'inventory.restock',
    steps: [
      { path: null, target: T.tabInventory, kind: 'tap' },
      { path: INVENTORY, target: T.inventoryTabs, kind: 'reach', until: T.restockForm },
      { path: INVENTORY, target: T.restockForm, allow: T.restockForm },
      { path: INVENTORY, target: T.restockSave, allow: T.restockSave },
    ],
  },
  voidSale: {
    permission: 'sales.void',
    steps: [
      { path: null, target: T.tabHistory, kind: 'tap' },
      { path: HISTORY, target: T.historyList, kind: 'tap' },
      { path: null, target: T.saleVoid, allow: T.saleVoid },
    ],
  },
  customerRecord: {
    permission: 'sales.read',
    steps: [
      { path: null, target: T.tabHistory, kind: 'tap' },
      { path: HISTORY, target: T.historyViews, kind: 'reach', until: T.customerList },
      { path: HISTORY, target: T.customerList, kind: 'tap' },
      { path: null, target: T.customerRecord, allow: T.customerRecord },
    ],
  },
  editCustomer: {
    permission: 'customers.edit',
    steps: [
      { path: null, target: T.tabHistory, kind: 'tap' },
      { path: HISTORY, target: T.historyViews, kind: 'reach', until: T.customerList },
      { path: HISTORY, target: T.customerList, kind: 'tap' },
      { path: null, target: T.customerEdit, kind: 'reach', until: T.customerEditForm },
      { path: null, target: T.customerEditForm, allow: T.customerEditForm },
      { path: null, target: T.customerEditSave, allow: T.customerEditSave },
    ],
  },
  legacyBalance: {
    permission: 'legacy_balances.import',
    steps: [
      { path: null, target: T.avatar, kind: 'tap' },
      { path: null, target: T.profileData, kind: 'tap' },
      { path: null, target: T.legacyForm, allow: T.legacyForm },
      { path: null, target: T.legacySave, allow: T.legacySave },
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
      path: place.path,
      target: place.target,
      kind: place.kind ?? 'look',
      allow: place.allow ?? null,
      until: place.until ?? null,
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
