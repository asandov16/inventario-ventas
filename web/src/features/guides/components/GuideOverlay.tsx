import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { practice } from '@/shared/domain/practice';
import { Button } from '@/shared/ui/Button';
import { cx } from '@/shared/ui/cx';

import { tapOutcome, type GuideStep } from '../domain/guides';
import { guideById, guideControls, useActiveGuide } from '../hooks/useGuides';
import { GUIDES_MESSAGES } from '../messages.es';
import styles from './GuideOverlay.module.css';
import { GUIDES_SHEET_PARAM } from './GuidesSheet';

/** How long to look for a step's element before saying it is not on screen. */
const FIND_TIMEOUT_MS = 2000;
const SPOTLIGHT_PADDING = 6;
/** Room the card needs beside the highlight; with less on both sides it sits at the bottom. */
const CARD_ROOM = 230;
/** How often a reach step checks whether what it waits for has appeared. */
const REACH_POLL_MS = 250;
/** Time for the app to handle a tap before a tap step moves on. */
const AFTER_TAP_MS = 150;
const SHAKE_MS = 500;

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

function isInside(target: string | null, node: Node): boolean {
  if (target === null) return false;
  for (const element of document.querySelectorAll(`[data-guide="${target}"]`)) {
    if (element.contains(node)) return true;
  }
  return false;
}

/**
 * The interactive guide (ADR-047, RF-GUI-01 to 09). It dims the app and highlights
 * the real element of each step. Look steps move on with Siguiente, tap steps when
 * the person taps what is highlighted, reach steps when something appears. Taps
 * anywhere else do nothing and the card shakes. While it is open practice mode is
 * on, so nothing is saved; when it ends everything is put back as it was.
 */
export function GuideOverlay() {
  const active = useActiveGuide();
  const guide = useMemo(() => (active ? guideById(active.id) : null), [active]);
  const step: GuideStep | undefined = guide && active ? guide.steps[active.step] : undefined;
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isSheetClosing = searchParams.has(GUIDES_SHEET_PARAM);
  // Where the step's element is; `key` says which step (and section) it was found for.
  const [found, setFound] = useState<{ key: string; box: Box | null }>({ key: '', box: null });
  const [isShaking, setIsShaking] = useState(false);
  const [blockedKey, setBlockedKey] = useState('');
  const nextRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const stepKey = active ? `${active.id}:${String(active.step)}:${location.pathname}` : '';
  const isInPlace = step !== undefined && (!step.path || location.pathname === step.path);

  // Where the person was when the guide began: they go back there when it ends (RF-GUI-05).
  const originRef = useRef<string | null>(null);
  const wasActiveRef = useRef(false);
  useEffect(() => {
    if (active && !isSheetClosing && originRef.current === null) {
      originRef.current = `${location.pathname}${location.search}`;
    }
    if (active) {
      wasActiveRef.current = true;
      return;
    }
    if (wasActiveRef.current) {
      wasActiveRef.current = false;
      const origin = originRef.current;
      originRef.current = null;
      if (origin && origin !== `${location.pathname}${location.search}`) {
        void navigate(origin, { replace: true });
      }
    }
  }, [active, isSheetClosing, location.pathname, location.search, navigate]);

  // A refused save says why on the card, and the card shakes (RF-GUI-04).
  useEffect(() => {
    if (!active) return;
    return practice.onBlocked(() => {
      setBlockedKey(stepKey);
      setIsShaking(true);
    });
  }, [active, stepKey]);

  useEffect(() => {
    if (!isShaking) return;
    const timer = window.setTimeout(() => {
      setIsShaking(false);
    }, SHAKE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [isShaking]);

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
        // Not on screen (e.g. an empty list): the card shows alone in the middle (RF-GUI-07).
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

  // Reach steps move on once what they wait for is on screen.
  useEffect(() => {
    if (!active || step?.kind !== 'reach' || step.until === null || isSheetClosing) return;
    const until = step.until;
    const timer = window.setInterval(() => {
      if (findVisible(until)) guideControls.goTo(active.step + 1);
    }, REACH_POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [active, step, isSheetClosing]);

  // Taps: the card always works; the rest depends on the step (RF-GUI-02/03).
  useEffect(() => {
    if (!active || !step || isSheetClosing) return;
    const current = active.step;
    const onTap = (event: Event) => {
      const node = event.target;
      if (!(node instanceof Node)) return;
      const outcome = tapOutcome(step.kind, {
        inCard: cardRef.current?.contains(node) ?? false,
        inTarget: isInside(step.target, node),
        inAllowed: isInside(step.allow, node),
      });
      if (outcome === 'block') {
        event.preventDefault();
        event.stopPropagation();
        if (event.type === 'click') setIsShaking(true);
        return;
      }
      if (outcome === 'pass-and-advance' && event.type === 'click') {
        window.setTimeout(() => {
          guideControls.goTo(current + 1);
        }, AFTER_TAP_MS);
      }
    };
    document.addEventListener('pointerdown', onTap, true);
    document.addEventListener('click', onTap, true);
    return () => {
      document.removeEventListener('pointerdown', onTap, true);
      document.removeEventListener('click', onTap, true);
    };
  }, [active, step, isSheetClosing]);

  const isReady = isInPlace && (step.target === null || found.key === stepKey);
  const box = step?.target && found.key === stepKey ? found.box : null;
  const isMissing = step?.target !== null && isReady && box === null;

  // Escape and the phone's Atrás leave the guide (RF-GUI-09); the main button takes the focus.
  useEffect(() => {
    if (!active) return;
    if (isReady) nextRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        guideControls.stop();
      }
    }
    function onBack() {
      guideControls.stop();
    }
    document.addEventListener('keydown', onKeyDown);
    // Not while the guides sheet is closing: that close is itself a step back in history.
    if (!isSheetClosing) window.addEventListener('popstate', onBack);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', onBack);
    };
  }, [active, isReady, isSheetClosing]);

  if (!guide || !active || !step || isSheetClosing) return null;

  const total = guide.steps.length;
  const isLast = active.step === total - 1;
  const isTour = guide.id === 'welcome';
  // A tap or reach step waits for the person, unless its element is not on screen.
  const waitsForTap = step.kind !== 'look' && !isMissing;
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
      aria-modal="false"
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
        <div
          ref={cardRef}
          className={cx(styles.card, hole === null && styles.center, isShaking && styles.shake)}
          style={cardStyle}
        >
          <p className={styles.guideName}>{guide.title}</p>
          <p className={styles.progress}>{GUIDES_MESSAGES.progress(active.step + 1, total)}</p>
          <div className={styles.progressBar} aria-hidden="true">
            <i style={{ width: `${String(((active.step + 1) / total) * 100)}%` }} />
          </div>
          <h2 className={styles.title}>{step.title}</h2>
          <p className={styles.body}>{isMissing ? GUIDES_MESSAGES.notOnScreen : step.body}</p>
          {blockedKey === stepKey && (
            <p className={styles.blocked} role="status">
              {GUIDES_MESSAGES.blocked}
            </p>
          )}
          {!isTour && blockedKey !== stepKey && (
            <p className={styles.practice}>{GUIDES_MESSAGES.practiceNote}</p>
          )}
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
                variant="ghost"
                onClick={() => {
                  guideControls.goTo(active.step - 1);
                }}
              >
                {GUIDES_MESSAGES.back}
              </Button>
            )}
            {waitsForTap ? (
              <p className={styles.tapHint}>{GUIDES_MESSAGES.tapHint}</p>
            ) : (
              <Button
                ref={nextRef}
                variant="go"
                onClick={() => {
                  if (isLast) guideControls.stop();
                  else guideControls.goTo(active.step + 1);
                }}
              >
                {isLast ? GUIDES_MESSAGES.done : GUIDES_MESSAGES.next}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
