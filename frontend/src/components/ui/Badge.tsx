import React from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/cn';

export type BadgeVariant = 'low' | 'moderate' | 'elevated' | 'verified' | 'neutral';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  readonly variant?: BadgeVariant;
  readonly icon?: React.ReactNode;
  readonly hideDefaultIcon?: boolean;
}

const badgeStyles: Record<BadgeVariant, string> = {
  low: 'bg-canvas border-border text-primary',
  moderate: 'bg-warning-surface border-warning-ink text-warning-ink',
  elevated: 'bg-warning-surface border-warning-ink text-warning-ink',
  verified: 'bg-surface border-primary text-primary',
  neutral: 'bg-canvas border-border text-muted',
};

const defaultIcons: Record<BadgeVariant, React.ReactNode> = {
  low: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
  moderate: <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />,
  elevated: <AlertOctagon className="h-4 w-4 shrink-0" aria-hidden="true" />,
  verified: <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
  neutral: <Info className="h-4 w-4 shrink-0" aria-hidden="true" />,
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  icon,
  hideDefaultIcon = false,
  className,
  children,
  ...props
}) => {
  const renderedIcon = icon ?? (hideDefaultIcon ? null : defaultIcons[variant]);

  return (
    <span
      className={cn(
        'inline-flex min-h-[32px] items-center gap-2 rounded-control border px-3 py-1 font-sans text-meta',
        badgeStyles[variant],
        className
      )}
      {...props}
    >
      {renderedIcon}
      <span className="inline-flex items-center gap-2">{children}</span>
    </span>
  );
};
