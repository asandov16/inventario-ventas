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
} as const;

export type GuideTarget = (typeof GUIDE_TARGETS)[keyof typeof GUIDE_TARGETS];
