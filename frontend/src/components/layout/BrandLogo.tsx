/**
 * HeartXAI 2.0 - Animated Brand Logo
 *
 * Once per visit, draws a crisp ECG heartbeat waveform into the logo emblem
 * and reveals "HeartXAI" letter by letter (1.2s total, ease-out, skippable).
 * Displays instantly when prefers-reduced-motion: reduce is active and never
 * blocks clicks or navigation.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import {
  hasSeenLogoIntro,
  prefersReducedMotion,
  startLogoIntro,
  type LogoIntroController,
} from '@/lib/motion';

const BRAND_LETTERS = ['H', 'e', 'a', 'r', 't', 'X', 'A', 'I'] as const;

export const BrandLogo: React.FC = () => {
  const pathRef = useRef<SVGPathElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const versionRef = useRef<HTMLSpanElement | null>(null);
  const controllerRef = useRef<LogoIntroController | null>(null);

  const [isAnimatingIntro, setIsAnimatingIntro] = useState<boolean>(
    () => !prefersReducedMotion() && !hasSeenLogoIntro()
  );

  const skipIntro = () => {
    controllerRef.current?.complete();
    setIsAnimatingIntro(false);
  };

  useEffect(() => {
    const pathElement = pathRef.current;
    const letterElements = letterRefs.current.filter(
      (node): node is HTMLSpanElement => node !== null
    );

    if (!pathElement || letterElements.length === 0) {
      return;
    }

    const controller = startLogoIntro({
      pathElement,
      letterElements,
      versionElement: versionRef.current,
      onComplete: () => {
        setIsAnimatingIntro(false);
      },
    });
    controllerRef.current = controller;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        controller.complete();
        setIsAnimatingIntro(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      controller.cancel();
      controllerRef.current = null;
    };
  }, []);

  return (
    <div className="relative flex shrink-0 items-center">
      <Link
        to="/dashboard"
        onClick={skipIntro}
        className="flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-control pr-1 font-display text-heading text-ink"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-primary text-surface">
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path
              ref={pathRef}
              d="M2 12H6.5L9 5.5L13 18.5L15.8 9L18 12H22"
            />
          </svg>
        </span>
        <span className="sr-only">HeartXAI 2.0</span>
        <span aria-hidden="true" className="inline-flex items-baseline">
          {BRAND_LETTERS.map((char, index) => (
            <span
              key={`${char}-${index}`}
              ref={(el) => {
                letterRefs.current[index] = el;
              }}
              className="inline-block"
            >
              {char}
            </span>
          ))}
          <span ref={versionRef} className="ml-1.5 inline-block">
            2.0
          </span>
        </span>
      </Link>

      {isAnimatingIntro && (
        <Button
          variant="secondary"
          size="sm"
          onClick={skipIntro}
          aria-label="Skip logo intro animation"
          className="absolute left-0 top-full z-dropdown mt-2 bg-surface px-3 text-caption text-muted shadow-card"
        >
          Skip intro
        </Button>
      )}
    </div>
  );
};
