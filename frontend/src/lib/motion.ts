/**
 * HeartXAI 2.0 - Motion & Choreography Utilities (anime.js)
 *
 * Implements restrained, clinically neutral motion:
 * - One-time-per-visit logo heartbeat draw + letter reveal (1.2s total, ease-out, skippable)
 * - Viewport-triggered card fade-in + 12px rise (400ms, 60ms stagger, ease-out)
 * - Never animates numeric metric values
 * - Shows everything instantly when prefers-reduced-motion: reduce is active
 * - Never blocks clicks or interactive elements
 */

import { animate, createTimeline, stagger, svg, type JSAnimation, type Timeline } from 'animejs';

export const LOGO_INTRO_SESSION_KEY = 'heartxai_logo_intro_seen';
export const LOGO_INTRO_TOTAL_MS = 1200;
export const CARD_ENTRANCE_DURATION_MS = 400;
export const CARD_ENTRANCE_STAGGER_MS = 60;
export const CARD_ENTRANCE_OFFSET_PX = 12;
export const BUTTON_PRESS_DURATION_MS = 120;
export const CARD_HOVER_DURATION_MS = 180;
export const TAB_INDICATOR_DURATION_MS = 220;
export const DRAWER_TRANSITION_DURATION_MS = 250;
export const COPY_TICK_DURATION_MS = 220;

export interface LogoIntroOptions {
  pathElement: SVGPathElement;
  letterElements: readonly HTMLElement[];
  versionElement?: HTMLElement | null;
  onComplete?: () => void;
}

export interface LogoIntroController {
  complete: () => void;
  cancel: () => void;
}

/**
 * Returns true when the user or OS has requested reduced motion.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Reads whether the once-per-visit logo intro has already completed in this browser session.
 */
export function hasSeenLogoIntro(): boolean {
  try {
    if (typeof window === 'undefined' || typeof window.sessionStorage === 'undefined') {
      return false;
    }
    return window.sessionStorage.getItem(LOGO_INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Records that the once-per-visit logo intro has completed for the current session.
 */
export function markLogoIntroSeen(): void {
  try {
    if (typeof window === 'undefined' || typeof window.sessionStorage === 'undefined') {
      return;
    }
    window.sessionStorage.setItem(LOGO_INTRO_SESSION_KEY, '1');
  } catch {
    // Ignore storage restrictions cleanly.
  }
}

/**
 * Clears logo intro session state (intended for automated tests).
 */
export function resetLogoIntroSession(): void {
  try {
    if (typeof window === 'undefined' || typeof window.sessionStorage === 'undefined') {
      return;
    }
    window.sessionStorage.removeItem(LOGO_INTRO_SESSION_KEY);
  } catch {
    // Ignore storage restrictions cleanly.
  }
}

function showLogoImmediately(
  pathElement: SVGPathElement,
  letterElements: readonly HTMLElement[],
  versionElement?: HTMLElement | null
): void {
  pathElement.setAttribute('pathLength', '1000');
  pathElement.setAttribute('stroke-dashoffset', '0');
  pathElement.setAttribute('stroke-dasharray', '1000 0');

  for (const letter of letterElements) {
    letter.style.opacity = '1';
    letter.style.transform = '';
    letter.style.willChange = '';
  }

  if (versionElement) {
    versionElement.style.opacity = '1';
    versionElement.style.transform = '';
    versionElement.style.willChange = '';
  }
}

/**
 * Runs the skippable 1.2s ease-out logo heartbeat draw + letter-by-letter reveal once per visit.
 * Returns a controller whose `complete()` immediately finishes the intro without blocking clicks.
 */
export function startLogoIntro({
  pathElement,
  letterElements,
  versionElement,
  onComplete,
}: LogoIntroOptions): LogoIntroController {
  if (prefersReducedMotion() || hasSeenLogoIntro()) {
    showLogoImmediately(pathElement, letterElements, versionElement);
    markLogoIntroSeen();
    onComplete?.();
    return {
      complete: () => undefined,
      cancel: () => undefined,
    };
  }

  let finished = false;
  let timeline: Timeline | null = null;

  const finalize = (markSeen: boolean) => {
    if (finished) return;
    finished = true;
    showLogoImmediately(pathElement, letterElements, versionElement);
    if (markSeen) {
      markLogoIntroSeen();
    }
    onComplete?.();
  };

  for (const letter of letterElements) {
    letter.style.opacity = '0';
    letter.style.transform = 'translateY(4px)';
    letter.style.willChange = 'opacity, transform';
  }
  if (versionElement) {
    versionElement.style.opacity = '0';
    versionElement.style.transform = 'translateY(2px)';
    versionElement.style.willChange = 'opacity, transform';
  }

  try {
    const drawable = svg.createDrawable(pathElement, 0, 0);

    timeline = createTimeline({
      defaults: { ease: 'outCubic' },
      onComplete: () => finalize(true),
    });

    // Heartbeat pulse draw (0ms -> 480ms)
    timeline.add(
      drawable,
      {
        draw: ['0 0', '0 1'],
        duration: 480,
        ease: 'outCubic',
      },
      0
    );

    // "HeartXAI" letter-by-letter reveal (440ms -> 1105ms across 8 letters)
    if (letterElements.length > 0) {
      timeline.add(
        letterElements,
        {
          opacity: [0, 1],
          translateY: [4, 0],
          duration: 280,
          delay: stagger(55),
          ease: 'outCubic',
        },
        440
      );
    }

    // Subtle "2.0" suffix completion landing at exactly 1200ms total
    if (versionElement) {
      timeline.add(
        versionElement,
        {
          opacity: [0, 1],
          translateY: [2, 0],
          duration: 200,
          ease: 'outCubic',
        },
        1000
      );
    }
  } catch {
    finalize(true);
    return {
      complete: () => undefined,
      cancel: () => undefined,
    };
  }

  return {
    complete: () => {
      if (finished) return;
      timeline?.complete();
      finalize(true);
    },
    cancel: () => {
      if (finished) return;
      finished = true;
      timeline?.cancel();
      showLogoImmediately(pathElement, letterElements, versionElement);
    },
  };
}

let sharedObserver: IntersectionObserver | null = null;
const pendingElements = new Set<HTMLElement>();
const activeAnimations = new Map<HTMLElement, JSAnimation>();
let reducedMotionListenerAttached = false;

function revealCardImmediately(element: HTMLElement): void {
  element.style.opacity = '';
  element.style.transform = '';
  element.style.willChange = '';
  element.dataset.hxEntered = '1';
}

function flushAllCardsImmediately(): void {
  for (const [el, anim] of activeAnimations.entries()) {
    anim.cancel();
    revealCardImmediately(el);
  }
  activeAnimations.clear();

  for (const el of pendingElements) {
    sharedObserver?.unobserve(el);
    revealCardImmediately(el);
  }
  pendingElements.clear();
}

function attachReducedMotionWatcher(): void {
  if (
    reducedMotionListenerAttached ||
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return;
  }
  reducedMotionListenerAttached = true;
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onChange = (event: MediaQueryListEvent) => {
    if (event.matches) {
      flushAllCardsImmediately();
    }
  };
  media.addEventListener?.('change', onChange);
}

function getCardObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return null;
  }
  if (sharedObserver) {
    return sharedObserver;
  }

  sharedObserver = new IntersectionObserver(
    (entries) => {
      const entering: HTMLElement[] = [];

      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const target = entry.target as HTMLElement;
        if (!pendingElements.has(target)) continue;
        pendingElements.delete(target);
        sharedObserver?.unobserve(target);
        entering.push(target);
      }

      if (entering.length === 0) return;

      if (prefersReducedMotion()) {
        for (const el of entering) {
          revealCardImmediately(el);
        }
        return;
      }

      for (const el of entering) {
        el.dataset.hxEntered = '1';
        el.style.willChange = 'opacity, transform';
      }

      const anim = animate(entering, {
        opacity: [0, 1],
        translateY: [CARD_ENTRANCE_OFFSET_PX, 0],
        duration: CARD_ENTRANCE_DURATION_MS,
        delay: stagger(CARD_ENTRANCE_STAGGER_MS),
        ease: 'outCubic',
        onComplete: () => {
          for (const el of entering) {
            activeAnimations.delete(el);
            el.style.opacity = '';
            el.style.transform = '';
            el.style.willChange = '';
          }
        },
      });

      for (const el of entering) {
        activeAnimations.set(el, anim);
      }
    },
    {
      threshold: 0.01,
      rootMargin: '0px',
    }
  );

  return sharedObserver;
}

/**
 * Registers a card element to fade in and rise 12px over 400ms (60ms stagger per batch)
 * when entering the viewport. Shows instantly when reduced motion is enabled or when
 * IntersectionObserver is unavailable. Never blocks pointer events.
 */
export function observeCardEntrance(element: HTMLElement): () => void {
  attachReducedMotionWatcher();

  if (element.dataset.hxEntered === '1' || prefersReducedMotion()) {
    revealCardImmediately(element);
    return () => undefined;
  }

  const observer = getCardObserver();
  if (!observer) {
    revealCardImmediately(element);
    return () => undefined;
  }

  element.style.opacity = '0';
  element.style.transform = `translateY(${CARD_ENTRANCE_OFFSET_PX}px)`;
  pendingElements.add(element);
  observer.observe(element);

  return () => {
    pendingElements.delete(element);
    observer.unobserve(element);
    const activeAnim = activeAnimations.get(element);
    if (activeAnim) {
      activeAnimations.delete(element);
      activeAnim.cancel();
    }
    if (element.dataset.hxEntered !== '1') {
      element.style.opacity = '';
      element.style.transform = '';
    }
  };
}

/**
 * Resets shared card observer state between unit tests.
 */
export function resetCardObserverForTesting(): void {
  sharedObserver?.disconnect();
  sharedObserver = null;
  pendingElements.clear();
  activeAnimations.clear();
  reducedMotionListenerAttached = false;
}

export interface SlideTabIndicatorOptions {
  readonly includeY?: boolean;
  readonly immediate?: boolean;
}

/**
 * Slides a shared active-tab indicator pill or underline over 220ms (ease-out)
 * to match the active tab element. Shows instantly when reduced motion is active
 * or when layout geometry is unavailable (e.g., JSDOM).
 */
export function slideTabIndicator(
  indicatorEl: HTMLElement | null,
  targetEl: HTMLElement | null,
  options: SlideTabIndicatorOptions = {}
): () => void {
  if (!indicatorEl || !targetEl || targetEl.offsetWidth === 0) {
    if (indicatorEl) {
      indicatorEl.style.opacity = '0';
    }
    return () => undefined;
  }

  const left = targetEl.offsetLeft;
  const top = targetEl.offsetTop;
  const width = targetEl.offsetWidth;
  const height = targetEl.offsetHeight;
  const includeY = options.includeY === true;

  indicatorEl.style.opacity = '1';

  if (options.immediate || prefersReducedMotion()) {
    indicatorEl.style.width = `${width}px`;
    if (includeY) {
      indicatorEl.style.height = `${height}px`;
      indicatorEl.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    } else {
      indicatorEl.style.transform = `translateX(${left}px)`;
    }
    return () => undefined;
  }

  const anim = animate(indicatorEl, {
    translateX: left,
    ...(includeY ? { translateY: top, height } : {}),
    width,
    duration: TAB_INDICATOR_DURATION_MS,
    ease: 'outCubic',
  });

  return () => {
    anim.cancel();
  };
}

/**
 * Draws an SVG checkmark tick (220ms, ease-out) upon copy success, or renders
 * instantaneously when prefers-reduced-motion: reduce is active.
 */
export function animateCopySuccessTick(
  pathElement: SVGPathElement | null,
  svgElement?: SVGSVGElement | null
): () => void {
  if (!pathElement) {
    return () => undefined;
  }

  if (prefersReducedMotion()) {
    pathElement.setAttribute('pathLength', '1000');
    pathElement.setAttribute('stroke-dashoffset', '0');
    pathElement.setAttribute('stroke-dasharray', '1000 0');
    if (svgElement) {
      svgElement.style.transform = '';
      svgElement.style.opacity = '1';
    }
    return () => undefined;
  }

  let drawAnim: JSAnimation | null = null;
  let popAnim: JSAnimation | null = null;

  try {
    const drawable = svg.createDrawable(pathElement, 0, 0);
    drawAnim = animate(drawable, {
      draw: ['0 0', '0 1'],
      duration: COPY_TICK_DURATION_MS,
      ease: 'outCubic',
      onComplete: () => {
        pathElement.setAttribute('stroke-dashoffset', '0');
        pathElement.setAttribute('stroke-dasharray', '1000 0');
      },
    });

    if (svgElement) {
      popAnim = animate(svgElement, {
        scale: [0.85, 1],
        opacity: [0.6, 1],
        duration: COPY_TICK_DURATION_MS,
        ease: 'outCubic',
        onComplete: () => {
          svgElement.style.transform = '';
          svgElement.style.opacity = '';
        },
      });
    }
  } catch {
    pathElement.setAttribute('pathLength', '1000');
    pathElement.setAttribute('stroke-dashoffset', '0');
    pathElement.setAttribute('stroke-dasharray', '1000 0');
  }

  return () => {
    drawAnim?.cancel();
    popAnim?.cancel();
  };
}
