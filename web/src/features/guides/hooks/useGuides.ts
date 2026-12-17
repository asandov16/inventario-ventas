import { useCallback, useState, useSyncExternalStore } from 'react';

import { buildGuide, guidesFor, type Guide, type GuideId } from '../domain/guides';
import { GUIDES_MESSAGES } from '../messages.es';

/** A guide with its Spanish text. */
export function guideById(id: GuideId): Guide {
  return buildGuide(id, GUIDES_MESSAGES.guides[id]);
}

/** The guides this person can follow, with their text. */
export function availableGuides(hasPermission: (code: string) => boolean): Guide[] {
  return guidesFor(hasPermission, (id) => GUIDES_MESSAGES.guides[id]);
}

/** The guide on screen and its step. One at a time for the whole app. */
export interface ActiveGuide {
  id: GuideId;
  step: number;
}

let active: ActiveGuide | null = null;
const listeners = new Set<() => void>();

function set(next: ActiveGuide | null) {
  active = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Starts, moves and stops the guide on screen. */
export const guideControls = {
  start: (id: GuideId) => {
    set({ id, step: 0 });
  },
  goTo: (step: number) => {
    if (active) set({ ...active, step });
  },
  stop: () => {
    set(null);
  },
};

export function useActiveGuide(): ActiveGuide | null {
  return useSyncExternalStore(subscribe, () => active);
}

/** Once per phone: set when the person starts or declines the welcome tour. */
export const WELCOME_SEEN_KEY = 'guides-welcome-seen';

function welcomeSeen(): boolean {
  try {
    return localStorage.getItem(WELCOME_SEEN_KEY) !== null;
  } catch {
    return true;
  }
}

/** The first-time banner that offers the welcome tour. */
export function useWelcomeBanner() {
  const [isVisible, setIsVisible] = useState(() => !welcomeSeen());
  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(WELCOME_SEEN_KEY, '1');
    } catch {
      // Private mode: the banner simply shows again next time.
    }
    setIsVisible(false);
  }, []);
  return { isVisible, dismiss };
}
