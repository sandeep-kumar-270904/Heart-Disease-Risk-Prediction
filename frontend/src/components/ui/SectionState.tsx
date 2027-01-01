import React from 'react';
import { cn } from '@/lib/cn';

export interface SectionStateProps {
  readonly icon: React.ReactNode;
  readonly title: string;
  readonly reason: string;
  readonly action?: React.ReactNode;
  readonly tone?: 'neutral' | 'warning';
  readonly className?: string;
}

/**
 * Canonical section state block for empty, no-results, error, and preview states.
 */
export const SectionState: React.FC<SectionStateProps> = ({
  icon,
  title,
  reason,
  action,
  tone = 'neutral',
  className,
}) => {
  const isWarning = tone === 'warning';
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-control border border-dashed px-6 py-8 text-center',
        isWarning
          ? 'border-warning-ink bg-warning-surface text-warning-ink'
          : 'border-border bg-canvas text-ink',
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-control border bg-surface',
          isWarning ? 'border-warning-ink text-warning-ink' : 'border-border text-primary'
        )}
      >
        {icon}
      </span>
      <div className="max-w-md space-y-1">
        <p
          className={cn(
            'font-sans text-label',
            isWarning ? 'text-warning-ink' : 'text-ink'
          )}
        >
          {title}
        </p>
        <p
          className={cn(
            'font-sans text-meta',
            isWarning ? 'text-warning-ink' : 'text-muted'
          )}
        >
          {reason}
        </p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
};

export interface SkeletonRowsProps {
  readonly rows?: number;
  readonly className?: string;
  readonly label?: string;
}

export const SkeletonRows: React.FC<SkeletonRowsProps> = ({
  rows = 3,
  className,
  label = 'Loading content',
}) => {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={cn('space-y-3', className)}>
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-16 animate-pulse rounded-control border border-border bg-canvas"
        />
      ))}
    </div>
  );
};
