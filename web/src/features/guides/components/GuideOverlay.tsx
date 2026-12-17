import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { Button } from '@/shared/ui/Button';
import { cx } from '@/shared/ui/cx';

import { guideById, guideControls, useActiveGuide } from '../hooks/useGuides';
import { GUIDES_MESSAGES } from '../messages.es';
import styles from './GuideOverlay.module.css';
import { GUIDES_SHEET_PARAM } from './GuidesSheet';

/** How long to look for a step's element before showing the card alone. */
const FIND_TIMEOUT_MS = 2000;
const SPOTLIGHT_PADDING = 6;
/** Room the card needs beside the highlight; with less on both sides it sits at the bottom. */
const CARD_ROOM = 210;

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

function sameBox(a: Box | null, b: Box | null): boolean {
  return (
    a !== null &&
    b !== null &&
    Math.round(a.top) === Math.round(b.top) &&
    Math.round(a.left) === Math.round(b.left) &&
    Math.round(a.width) === Math.round(b.width) &&
    Math.round(a.height) === Math.round(b.height)
  );
}

/** The element on screen for a target: inside the visible section, not one sliding past. */
function findVisible(target: string): HTMLElement | null {
  for (const element of document.querySelectorAll<HTMLElement>(`[data-guide="${target}"]`)) {
    const box = element.getBoundingClientRect();
    if (box.width > 0 && box.left >= -1 && box.right <= window.innerWidth + 1) return element;
  }
  return null;
}

/**
 * The quick guide on screen (plan PR 6c): dims the app, highlights the real element of
 * each step and explains it. It only points: the person still taps the app themselves.
 */
export function GuideOverlay() {
  const active = useActiveGuide();
  const guide = useMemo(() => (active ? guideById(active.id) : null), [active]);
  const step = guide && active ? guide.steps[active.step] : undefined;
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isSheetClosing = searchParams.has(GUIDES_SHEET_PARAM);
  // Where the step's element is; `key` says which step (and section) it was found for.
  const [found, setFound] = useState<{ key: string; box: Box | null }>({ key: '', box: null });
  const nextRef = useRef<HTMLButtonElement>(null);
  const stepKey = active ? `${active.id}:${String(active.step)}:${location.pathname}` : '';
  const isInPlace = step !== undefined && (!step.path || location.pathname === step.path);

  // Go to the step's section (after the guides sheet has closed).
  useEffect(() => {
    if (!step?.path || isSheetClosing || location.pathname === step.path) return;
    void navigate(step.path, { replace: true });
  }, [step, isSheetClosing, location.pathname, navigate]);

  // Find the element once the section has stopped moving, then follow it.
  useEffect(() => {
    const target = step?.target;
    if (!target || isSheetClosing || !isInPlace) return;
    const startedAt = performance.now();
    let frame = 0;
    let previous: Box | null = null;
    let element: HTMLElement | null = null;

    const measure = () => {
      if (!element) return;
      const rect = element.getBoundingClientRect();
      setFound({
        key: stepKey,
        box: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
      });
    };
    const search = () => {
      const candidate = findVisible(target);
      if (candidate) {
        const rect = candidate.getBoundingClientRect();
        const current = { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
        if (sameBox(previous, current)) {
          element = candidate;
          // Bring it into view: small elements to the middle, tall ones (a whole list) to its start.
          const isTall = rect.height > window.innerHeight / 2;
          if (
            isTall
              ? rect.top < 0 || rect.top > window.innerHeight * 0.6
              : rect.top < 0 || rect.bottom > window.innerHeight
          ) {
            candidate.scrollIntoView({ block: isTall ? 'start' : 'center' });
          }
          measure();
          return;
        }
        previous = current;
      }
      if (performance.now() - startedAt > FIND_TIMEOUT_MS) {
        // Not on screen (e.g. an empty list): the card shows alone in the middle.
        setFound({ key: stepKey, box: null });
        return;
      }
      frame = requestAnimationFrame(search);
    };
    frame = requestAnimationFrame(search);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [step, isSheetClosing, isInPlace, stepKey]);

  const isReady = isInPlace && (step.target === null || found.key === stepKey);
  const box = step?.target && found.key === stepKey ? found.box : null;

  // Escape leaves the guide; the main button takes the focus on every step.
  useEffect(() => {
    if (!active) return;
    if (isReady) nextRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        guideControls.stop();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [active, isReady]);

  if (!guide || !active || !step || isSheetClosing) return null;

  const isLast = active.step === guide.steps.length - 1;
  // The highlight covers only the part of the element that is on screen.
  const viewHeight = window.innerHeight;
  const hole =
    box === null
      ? null
      : {
          top: Math.max(box.top, 0),
          bottom: Math.min(box.top + box.height, viewHeight),
          left: box.left,
          width: box.width,
        };
  const cardStyle =
    hole === null
      ? undefined
      : viewHeight - hole.bottom >= CARD_ROOM
        ? { top: hole.bottom + SPOTLIGHT_PADDING + 12 }
        : hole.top >= CARD_ROOM
          ? { bottom: viewHeight - hole.top + SPOTLIGHT_PADDING + 12 }
          : { bottom: 16 };

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={GUIDES_MESSAGES.overlayLabel(guide.title)}
      data-testid="guide-overlay"
    >
      {hole ? (
        <div
          className={styles.spotlight}
          style={{
            top: hole.top - SPOTLIGHT_PADDING,
            left: hole.left - SPOTLIGHT_PADDING,
            width: hole.width + SPOTLIGHT_PADDING * 2,
            height: hole.bottom - hole.top + SPOTLIGHT_PADDING * 2,
          }}
        />
      ) : (
        <div className={styles.backdrop} />
      )}
      {isReady && (
        <div className={cx(styles.card, hole === null && styles.center)} style={cardStyle}>
          <p className={styles.progress}>
            {GUIDES_MESSAGES.progress(active.step + 1, guide.steps.length)}
          </p>
          <h2 className={styles.title}>{step.title}</h2>
          <p className={styles.body}>{step.body}</p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.exit}
              onClick={() => {
                guideControls.stop();
              }}
            >
              {GUIDES_MESSAGES.exit}
            </button>
            {active.step > 0 && (
              <Button
                variant="light"
                onClick={() => {
                  guideControls.goTo(active.step - 1);
                }}
              >
                {GUIDES_MESSAGES.back}
              </Button>
            )}
            <Button
              ref={nextRef}
              onClick={() => {
                if (isLast) guideControls.stop();
                else guideControls.goTo(active.step + 1);
              }}
            >
              {isLast ? GUIDES_MESSAGES.done : GUIDES_MESSAGES.next}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
