import React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon' | 'outline' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly asChild?: boolean;
  readonly isLoading?: boolean;
  readonly loadingText?: string;
  readonly leftIcon?: React.ReactNode;
  readonly rightIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-surface border border-primary hover:bg-ink hover:border-ink disabled:bg-canvas disabled:text-muted disabled:border-border',
  secondary:
    'bg-surface text-ink border border-border hover:bg-canvas hover:border-primary hover:text-primary disabled:bg-canvas disabled:text-muted disabled:border-border',
  outline:
    'bg-surface text-ink border border-border hover:bg-canvas hover:border-primary hover:text-primary disabled:bg-canvas disabled:text-muted disabled:border-border',
  ghost:
    'bg-transparent text-ink border border-transparent hover:bg-canvas hover:border-border disabled:bg-transparent disabled:text-muted disabled:border-transparent',
  icon:
    'bg-surface text-muted border border-border hover:bg-canvas hover:border-primary hover:text-ink disabled:bg-canvas disabled:text-muted disabled:border-border',
  danger:
    'bg-warning-surface text-warning-ink border border-warning-ink hover:bg-surface disabled:bg-canvas disabled:text-muted disabled:border-border',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'hx-btn px-3 py-2 text-label',
  md: 'hx-btn px-4 py-2 text-label',
  lg: 'hx-btn min-h-[48px] px-6 py-3 text-label',
  icon: 'hx-btn-icon p-0 text-label',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size,
      asChild = false,
      isLoading = false,
      loadingText,
      leftIcon,
      rightIcon,
      disabled,
      type = 'button',
      children,
      ...props
    },
    ref
  ) => {
    const resolvedSize: ButtonSize = size ?? (variant === 'icon' ? 'icon' : 'md');
    const isDisabled = Boolean(disabled || isLoading);
    const Comp = asChild ? Slot : 'button';

    const baseClasses = cn(
      'inline-flex items-center justify-center gap-2 rounded-control font-sans transition-transform duration-150',
      'active:scale-[0.98] active:opacity-90 disabled:active:scale-100 disabled:active:opacity-100',
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
      'disabled:cursor-not-allowed',
      variantClasses[variant],
      sizeClasses[resolvedSize],
      className
    );

    if (asChild) {
      return (
        <Comp ref={ref} className={baseClasses} {...props}>
          {children}
        </Comp>
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-disabled={isDisabled || undefined}
        aria-busy={isLoading || undefined}
        className={baseClasses}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            {resolvedSize !== 'icon' ? (
              <span>{loadingText ?? children}</span>
            ) : (
              loadingText && <span className="sr-only">{loadingText}</span>
            )}
          </>
        ) : (
          <>
            {leftIcon && (
              <span className="inline-flex shrink-0" aria-hidden="true">
                {leftIcon}
              </span>
            )}
            {children}
            {rightIcon && (
              <span className="inline-flex shrink-0" aria-hidden="true">
                {rightIcon}
              </span>
            )}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
