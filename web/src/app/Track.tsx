import { useEffect, useLayoutEffect, useRef } from 'react';

import type { Section } from './sections';
import styles from './Track.module.css';

/** Wait this long after the last scroll event before reading the snapped panel. */
const SCROLL_SETTLE_MS = 80;
/** A scroll the app started that has not arrived by then was interrupted (e.g. by a swipe). */
const PROGRAMMATIC_SCROLL_MS = 1500;

interface TrackProps {
  activeIndex: number;
  sections: readonly Section[];
  /** Called when a swipe settles on another panel. */
  onSwipe: (index: number) => void;
}

/**
 * The sections side by side with CSS scroll-snap (RF-UX-02). The route is the
 * source of truth: when it changes, the Track scrolls to it; when a swipe settles
 * on another panel, the Track reports it so the route can follow.
 *
 * A scroll the Track starts itself is never read as a swipe, so a position caught
 * on the way can never send the person to the wrong section.
 */
export function Track({ activeIndex, sections, onSwipe }: TrackProps) {
  const trackRef = useRef<HTMLElement>(null);
  const activeIndexRef = useRef(activeIndex);
  // Where a scroll the Track started is going, and when it started.
  const programmaticRef = useRef<{ left: number; at: number } | null>(null);

  // Route → scroll, instantly: a tapped section shows at once (a finger swipe keeps its own
  // native motion). An animated scroll here was slow enough on WebKit to be caught half-way.
  useLayoutEffect(() => {
    activeIndexRef.current = activeIndex;
    const track = trackRef.current;
    if (!track) return;
    const left = activeIndex * track.clientWidth;
    if (Math.abs(track.scrollLeft - left) > 1) {
      programmaticRef.current = { left, at: performance.now() };
      track.scrollTo({ left, behavior: 'instant' });
    }
  }, [activeIndex]);

  // Swipe → route, once scrolling settles; and re-snap instantly on resize.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;

    function settle() {
      if (!track) return;
      const programmatic = programmaticRef.current;
      if (programmatic) {
        const arrived = Math.abs(track.scrollLeft - programmatic.left) <= 1;
        const age = performance.now() - programmatic.at;
        if (!arrived && age <= PROGRAMMATIC_SCROLL_MS) {
          // Still on its way (or paused): look again once it should have arrived.
          settleTimer = setTimeout(settle, PROGRAMMATIC_SCROLL_MS - age + SCROLL_SETTLE_MS);
          return;
        }
        programmaticRef.current = null;
        if (arrived) return;
      }
      const index = Math.round(track.scrollLeft / track.clientWidth);
      if (index !== activeIndexRef.current) onSwipe(index);
    }

    function onScroll() {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settle, SCROLL_SETTLE_MS);
    }

    // Keep the active panel snapped when the Track changes width (rotation, breakpoint).
    // Only the width: a height change (a section loading its content) must not undo a swipe.
    let lastWidth = track.clientWidth;
    const observer = new ResizeObserver(() => {
      if (track.clientWidth === lastWidth) return;
      lastWidth = track.clientWidth;
      const left = activeIndexRef.current * track.clientWidth;
      programmaticRef.current = { left, at: performance.now() };
      track.scrollTo({ left, behavior: 'instant' });
    });

    track.addEventListener('scroll', onScroll, { passive: true });
    observer.observe(track);
    return () => {
      clearTimeout(settleTimer);
      track.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, [onSwipe]);

  return (
    <main ref={trackRef} className={styles.track}>
      {sections.map(({ id, label, Component }, index) => (
        <section
          key={id}
          className={styles.panel}
          aria-label={label}
          // Off-screen panels stay rendered for the swipe, but out of focus and screen readers.
          inert={index !== activeIndex}
        >
          <div className={styles.inner}>
            <Component />
          </div>
        </section>
      ))}
    </main>
  );
}
