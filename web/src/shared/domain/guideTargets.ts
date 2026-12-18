/**
 * Names of the screen elements the quick guides point at (data-guide="…").
 * Components mark an element with one of these; a guide step names the same one.
 */
export const GUIDE_TARGETS = {
  tabHome: 'tab-home',
  tabSell: 'tab-sell',
  tabHistory: 'tab-history',
  tabReceivables: 'tab-receivables',
  tabInventory: 'tab-inventory',
  help: 'help',
  homePeriod: 'home-period',
  homeAttention: 'home-attention',
  sellSearch: 'sell-search',
  sellCatalog: 'sell-catalog',
  sellCart: 'sell-cart',
  receivablesTabs: 'receivables-tabs',
  receivablesList: 'receivables-list',
  inventoryTabs: 'inventory-tabs',
  historyViews: 'history-views',
  historyList: 'history-list',
  avatar: 'avatar',
  // Interactive guides (ADR-047): elements a step taps, waits for or allows.
  sellCharge: 'sell-charge',
  checkoutSheet: 'checkout-sheet',
  checkoutCustomer: 'checkout-customer',
  checkoutCustomerDone: 'checkout-customer-done',
  checkoutPayType: 'checkout-pay-type',
  checkoutPlan: 'checkout-plan',
  checkoutRegister: 'checkout-register',
  saleSheet: 'sale-sheet',
  salePayForm: 'sale-pay-form',
  salePaySave: 'sale-pay-save',
  saleReminder: 'sale-reminder',
  saleVoid: 'sale-void',
  restockForm: 'restock-form',
  restockSave: 'restock-save',
  customerList: 'customer-list',
  customerRecord: 'customer-record',
  customerEdit: 'customer-edit',
  customerEditForm: 'customer-edit-form',
  customerEditSave: 'customer-edit-save',
  profileData: 'profile-data',
  legacyForm: 'legacy-form',
  legacySave: 'legacy-save',
} as const;

export type GuideTarget = (typeof GUIDE_TARGETS)[keyof typeof GUIDE_TARGETS];
