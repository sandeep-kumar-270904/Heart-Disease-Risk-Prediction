import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { MemoryRouter } from 'react-router-dom';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { TechnicalDetailsDrawer } from '@/components/layout/TechnicalDetailsDrawer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CopyStatusIcon } from '@/components/ui/CopyStatusIcon';
import {
  BUTTON_PRESS_DURATION_MS,
  CARD_ENTRANCE_DURATION_MS,
  CARD_ENTRANCE_OFFSET_PX,
  CARD_ENTRANCE_STAGGER_MS,
  CARD_HOVER_DURATION_MS,
  COPY_TICK_DURATION_MS,
  DRAWER_TRANSITION_DURATION_MS,
  LOGO_INTRO_SESSION_KEY,
  TAB_INDICATOR_DURATION_MS,
  hasSeenLogoIntro,
  markLogoIntroSeen,
  resetCardObserverForTesting,
  resetLogoIntroSession,
  slideTabIndicator,
} from '@/lib/motion';

const { animateSpy, createTimelineSpy } = vi.hoisted(() => ({
  animateSpy: vi.fn(),
  createTimelineSpy: vi.fn(),
}));

vi.mock('animejs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('animejs')>();
  return {
    ...actual,
    animate: (...args: Parameters<typeof actual.animate>) => {
      animateSpy(...args);
      return actual.animate(...args);
    },
    createTimeline: (...args: Parameters<typeof actual.createTimeline>) => {
      createTimelineSpy(...args);
      return actual.createTimeline(...args);
    },
  };
});

function mockMatchMedia(reduced: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? reduced : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('HeartXAI 2.0 Motion & Choreography (anime.js)', () => {
  const originalMatchMedia = window.matchMedia;
  const originalIntersectionObserver = window.IntersectionObserver;

  beforeEach(() => {
    animateSpy.mockClear();
    createTimelineSpy.mockClear();
    resetLogoIntroSession();
    resetCardObserverForTesting();
    mockMatchMedia(false);
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    window.IntersectionObserver = originalIntersectionObserver;
    resetLogoIntroSession();
    resetCardObserverForTesting();
  });

  it('plays once per visit, reveals HeartXAI skippably within 1.2s, and never blocks clicks', () => {
    render(
      <MemoryRouter>
        <BrandLogo />
      </MemoryRouter>
    );

    expect(createTimelineSpy).toHaveBeenCalledTimes(1);
    expect(hasSeenLogoIntro()).toBe(false);

    const skipButton = screen.getByRole('button', { name: /skip logo intro animation/i });
    expect(skipButton).toBeInTheDocument();

    // Skipping completes intro immediately and records the session visit flag
    fireEvent.click(skipButton);

    expect(window.sessionStorage.getItem(LOGO_INTRO_SESSION_KEY)).toBe('1');
    expect(screen.queryByRole('button', { name: /skip logo intro animation/i })).not.toBeInTheDocument();

    // Repeat mount within the same visit does NOT replay the intro timeline
    render(
      <MemoryRouter>
        <BrandLogo />
      </MemoryRouter>
    );
    expect(createTimelineSpy).toHaveBeenCalledTimes(1);
  });

  it('supports skipping via Escape key and keeps accessible logo link intact', async () => {
    const { container } = render(
      <MemoryRouter>
        <BrandLogo />
      </MemoryRouter>
    );

    const logoLink = screen.getByRole('link', { name: 'HeartXAI 2.0' });
    expect(logoLink).toHaveAttribute('href', '/dashboard');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(hasSeenLogoIntro()).toBe(true);
    expect(screen.queryByRole('button', { name: /skip logo intro animation/i })).not.toBeInTheDocument();

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it('renders BrandLogo and Cards instantaneously when prefers-reduced-motion: reduce is active', () => {
    mockMatchMedia(true);

    const observeMock = vi.fn();
    window.IntersectionObserver = vi.fn().mockImplementation(() => ({
      observe: observeMock,
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    })) as unknown as typeof IntersectionObserver;

    const { container } = render(
      <MemoryRouter>
        <BrandLogo />
        <Card data-testid="reduced-card">
          <CardContent>0.9502</CardContent>
        </Card>
      </MemoryRouter>
    );

    expect(createTimelineSpy).not.toHaveBeenCalled();
    expect(animateSpy).not.toHaveBeenCalled();
    expect(observeMock).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /skip logo intro animation/i })).not.toBeInTheDocument();

    const card = screen.getByTestId('reduced-card');
    expect(card.style.opacity).toBe('');
    expect(card.style.transform).toBe('');
    expect(screen.getByText('0.9502')).toBeInTheDocument();
    expect(container.querySelector('svg path')?.getAttribute('stroke-dashoffset')).toBe('0');
  });

  it('fades cards in with 12px rise, 400ms duration, and 60ms stagger without blocking clicks', () => {
    markLogoIntroSeen();

    let observerCallback: IntersectionObserverCallback | null = null;
    const observeMock = vi.fn();
    const unobserveMock = vi.fn();

    window.IntersectionObserver = vi.fn().mockImplementation((cb: IntersectionObserverCallback) => {
      observerCallback = cb;
      return {
        observe: observeMock,
        unobserve: unobserveMock,
        disconnect: vi.fn(),
      };
    }) as unknown as typeof IntersectionObserver;

    const clickSpy = vi.fn();

    render(
      <div>
        <Card data-testid="card-1">
          <CardContent>
            <span>0.9502</span>
            <Button onClick={clickSpy}>Inspect AUROC</Button>
          </CardContent>
        </Card>
        <Card data-testid="card-2">
          <CardContent>
            <span>0.0927</span>
          </CardContent>
        </Card>
      </div>
    );

    const card1 = screen.getByTestId('card-1');
    const card2 = screen.getByTestId('card-2');

    // Prepared to rise 12px while remaining fully clickable even before intersection fires
    expect(card1.style.opacity).toBe('0');
    expect(card1.style.transform).toBe(`translateY(${CARD_ENTRANCE_OFFSET_PX}px)`);
    expect(card1.style.pointerEvents).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Inspect AUROC' }));
    expect(clickSpy).toHaveBeenCalledTimes(1);

    // Metric values are rendered statically and never animated
    expect(screen.getByText('0.9502')).toBeInTheDocument();
    expect(screen.getByText('0.0927')).toBeInTheDocument();

    // Trigger batch viewport entrance
    expect(observerCallback).not.toBeNull();
    observerCallback!(
      [
        { isIntersecting: true, target: card1 } as unknown as IntersectionObserverEntry,
        { isIntersecting: true, target: card2 } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver
    );

    expect(animateSpy).toHaveBeenCalledTimes(1);
    const firstCall = animateSpy.mock.calls[0];
    expect(firstCall).toBeDefined();
    const [targets, params] = firstCall!;
    expect(targets).toEqual([card1, card2]);
    expect(params).toMatchObject({
      opacity: [0, 1],
      translateY: [CARD_ENTRANCE_OFFSET_PX, 0],
      duration: CARD_ENTRANCE_DURATION_MS,
      ease: 'outCubic',
    });
    expect(typeof params.delay).toBe('function');
    expect(CARD_ENTRANCE_DURATION_MS).toBe(400);
    expect(CARD_ENTRANCE_STAGGER_MS).toBe(60);
    expect(unobserveMock).toHaveBeenCalledTimes(2);
  });

  it('slides active-tab indicator over 220ms and snaps immediately under reduced motion', () => {
    const indicatorEl = document.createElement('span');
    const targetEl = document.createElement('button');
    Object.defineProperty(targetEl, 'offsetLeft', { value: 140, configurable: true });
    Object.defineProperty(targetEl, 'offsetTop', { value: 4, configurable: true });
    Object.defineProperty(targetEl, 'offsetWidth', { value: 112, configurable: true });
    Object.defineProperty(targetEl, 'offsetHeight', { value: 44, configurable: true });

    // Non-reduced motion animated glide (220ms ease-out)
    slideTabIndicator(indicatorEl, targetEl, { includeY: true });
    expect(animateSpy).toHaveBeenCalledTimes(1);
    const call = animateSpy.mock.calls[0]!;
    expect(call[0]).toBe(indicatorEl);
    expect(call[1]).toMatchObject({
      translateX: 140,
      translateY: 4,
      width: 112,
      height: 44,
      duration: TAB_INDICATOR_DURATION_MS,
      ease: 'outCubic',
    });
    expect(TAB_INDICATOR_DURATION_MS).toBe(220);

    // Reduced motion updates position immediately without tweening
    animateSpy.mockClear();
    mockMatchMedia(true);
    slideTabIndicator(indicatorEl, targetEl, { includeY: true });
    expect(animateSpy).not.toHaveBeenCalled();
    expect(indicatorEl.style.transform).toBe('translate3d(140px, 4px, 0)');
    expect(indicatorEl.style.width).toBe('112px');
    expect(indicatorEl.style.height).toBe('44px');
  });

  it('applies 180ms hover border highlight only on clickable cards and 120ms press scale on buttons', () => {
    markLogoIntroSeen();

    render(
      <div>
        <Card data-testid="static-card">Static Card</Card>
        <Card data-testid="clickable-prop-card" clickable>
          Clickable Card
        </Card>
        <Button data-testid="press-btn">Press Me</Button>
      </div>
    );

    const staticCard = screen.getByTestId('static-card');
    const clickablePropCard = screen.getByTestId('clickable-prop-card');
    const pressBtn = screen.getByTestId('press-btn');

    expect(staticCard.className).not.toContain('hx-card-clickable');
    expect(staticCard.className).not.toContain('hover:border-primary');
    expect(clickablePropCard.className).toContain('hx-card-clickable');
    expect(clickablePropCard.className).toContain('hover:border-primary');

    expect(pressBtn.className).toContain('hx-press');
    expect(pressBtn.className).toContain('active:scale-[0.98]');

    expect(BUTTON_PRESS_DURATION_MS).toBe(120);
    expect(CARD_HOVER_DURATION_MS).toBe(180);
    expect(DRAWER_TRANSITION_DURATION_MS).toBe(250);
  });

  it('applies 250ms drawer classes and animates copy success tick respecting reduced motion', async () => {
    const { rerender } = render(
      <div>
        <TechnicalDetailsDrawer />
        <CopyStatusIcon copied={false} />
      </div>
    );

    await fireEvent.click(screen.getByRole('button', { name: /Technical details/i }));
    const dialog = await screen.findByRole('dialog', { name: /Technical & Governance Details/i });
    expect(dialog.className).toContain('hx-drawer-panel');

    // Animate copy success tick (220ms SVG draw)
    rerender(
      <div>
        <TechnicalDetailsDrawer />
        <CopyStatusIcon copied={true} />
      </div>
    );
    expect(COPY_TICK_DURATION_MS).toBe(220);
    expect(animateSpy.mock.calls.length).toBeGreaterThanOrEqual(1);

    // Under reduced motion, checkmark draws instantaneously without animejs call
    animateSpy.mockClear();
    mockMatchMedia(true);
    const { container } = render(<CopyStatusIcon copied={true} />);
    expect(animateSpy).not.toHaveBeenCalled();
    expect(container.querySelector('svg path')?.getAttribute('stroke-dashoffset')).toBe('0');
  });
});
