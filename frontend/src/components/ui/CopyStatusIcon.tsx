import React, { useEffect, useRef } from 'react';
import { Copy } from 'lucide-react';
import { cn } from '@/lib/cn';
import { animateCopySuccessTick } from '@/lib/motion';

export interface CopyStatusIconProps {
  readonly copied: boolean;
  readonly className?: string;
  readonly copiedClassName?: string;
}

/**
 * Renders the standard Copy icon when idle and transitions to an animated
 * SVG checkmark tick (220ms ease-out; instant under reduced motion) on copy success.
 */
export const CopyStatusIcon: React.FC<CopyStatusIconProps> = ({
  copied,
  className,
  copiedClassName = 'text-primary',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    if (!copied) return;
    return animateCopySuccessTick(pathRef.current, svgRef.current);
  }, [copied]);

  if (!copied) {
    return <Copy className={cn('h-4 w-4 shrink-0', className)} aria-hidden="true" />;
  }

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 24 24"
      className={cn('h-4 w-4 shrink-0', copiedClassName, className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path ref={pathRef} d="M20 6 9 17l-5-5" />
    </svg>
  );
};
