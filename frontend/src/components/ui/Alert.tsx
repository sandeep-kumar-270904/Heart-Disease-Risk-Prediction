import React from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export type AlertSeverity = 'emergency' | 'warning' | 'info' | 'success';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly severity?: AlertSeverity;
  readonly title: string;
  readonly description?: string;
  readonly action?: React.ReactNode;
  readonly onDismiss?: () => void;
}

const severityStyles: Record<
  AlertSeverity,
  { container: string; title: string; body: string; icon: React.ReactNode; role: 'alert' | 'status' }
> = {
  emergency: {
    container:
      'bg-warning-surface border border-warning-ink border-l-4 border-l-warning-ink text-warning-ink',
    title: 'font-sans text-label font-medium text-warning-ink',
    body: 'font-sans text-body text-warning-ink',
    icon: <AlertOctagon className="h-5 w-5 shrink-0 text-warning-ink" aria-hidden="true" />,
    role: 'alert',
  },
  warning: {
    container:
      'bg-warning-surface border border-border border-l-4 border-l-warning-ink text-warning-ink',
    title: 'font-sans text-label font-medium text-warning-ink',
    body: 'font-sans text-body text-warning-ink',
    icon: <AlertTriangle className="h-5 w-5 shrink-0 text-warning-ink" aria-hidden="true" />,
    role: 'alert',
  },
  info: {
    container: 'bg-surface border border-border border-l-4 border-l-primary text-ink',
    title: 'font-sans text-label font-medium text-ink',
    body: 'font-sans text-body text-muted',
    icon: <Info className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />,
    role: 'status',
  },
  success: {
    container: 'bg-surface border border-border border-l-4 border-l-primary text-ink',
    title: 'font-sans text-label font-medium text-ink',
    body: 'font-sans text-body text-muted',
    icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />,
    role: 'status',
  },
};

export const Alert: React.FC<AlertProps> = ({
  severity = 'info',
  title,
  description,
  action,
  onDismiss,
  className,
  children,
  ...props
}) => {
  const styles = severityStyles[severity];

  return (
    <div
      role={styles.role}
      aria-live={styles.role === 'alert' ? 'assertive' : 'polite'}
      className={cn(
        'flex items-start gap-4 rounded-control p-4 shadow-none',
        styles.container,
        className
      )}
      {...props}
    >
      <div className="mt-1">{styles.icon}</div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className={styles.title}>{title}</p>
        {description && <p className={styles.body}>{description}</p>}
        {children && <div className={styles.body}>{children}</div>}
        {action && <div className="pt-2">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={`Dismiss ${title}`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-control text-ink transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
