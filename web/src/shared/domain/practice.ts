/**
 * Practice mode (ADR-047, RF-GUI-04/05): on while an interactive guide is open.
 * Nothing is saved while it is on: the write gateway refuses every write and the
 * save buttons do nothing. When it ends, everything that registered a snapshot
 * is put back as it was.
 *
 * It lives in shared/domain because both the write gateway (shared/api) and the
 * buttons (shared/ui) read it. It is a plain in-memory switch: no React, no I/O.
 */

/** Takes a copy of some state and returns the function that puts it back. */
export type TakeSnapshot = () => () => void;

let isOn = false;
const listeners = new Set<() => void>();
const blockedListeners = new Set<() => void>();
const participants = new Set<TakeSnapshot>();
let restores: (() => void)[] = [];

function notify() {
  for (const listener of listeners) listener();
}

export const practice = {
  isActive(): boolean {
    return isOn;
  },

  /** Turns practice on and copies the state of everyone registered. */
  start(): void {
    if (isOn) return;
    restores = [...participants].map((take) => take());
    isOn = true;
    notify();
  },

  /** Turns practice off and puts every registered state back, newest first. */
  stop(): void {
    if (!isOn) return;
    isOn = false;
    for (const restore of restores.reverse()) restore();
    restores = [];
    notify();
  },

  /** For state that a guide may change (the cart, the Cobrar form). Returns "unregister". */
  register(take: TakeSnapshot): () => void {
    participants.add(take);
    return () => {
      participants.delete(take);
    };
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** A save was refused: whoever shows the guide tells the person why. */
  blocked(): void {
    for (const listener of blockedListeners) listener();
  },

  onBlocked(listener: () => void): () => void {
    blockedListeners.add(listener);
    return () => {
      blockedListeners.delete(listener);
    };
  },
};
