import React, { useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  readonly label: string;
  readonly helperText?: string;
  readonly error?: string;
  readonly unitAffix?: string;
  readonly leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      helperText,
      error,
      unitAffix,
      leftIcon,
      required,
      disabled,
      className,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id ?? `hx-input-${generatedId}`;
    const helperId = `${inputId}-help`;
    const errorId = `${inputId}-error`;

    const describedByIds: string[] = [];
    if (helperText) describedByIds.push(helperId);
    if (error) describedByIds.push(errorId);

    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={inputId} className="font-sans text-label text-ink">
          {label}
          {required && (
            <>
              <span aria-hidden="true" className="ml-1 text-warning-ink">
                *
              </span>
              <span className="sr-only"> (Required)</span>
            </>
          )}
        </label>

        <div className="relative flex items-center">
          {leftIcon && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 flex items-center text-muted"
            >
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            required={required}
            disabled={disabled}
            aria-required={required || undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={describedByIds.length > 0 ? describedByIds.join(' ') : undefined}
            className={cn(
              'min-h-[44px] w-full rounded-control border bg-surface px-4 py-2 font-sans text-body text-ink placeholder:text-muted',
              'transition-colors duration-[180ms]',
              'focus:border-primary',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              'disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted',
              error
                ? 'border-warning-ink bg-warning-surface text-warning-ink'
                : 'border-border hover:border-primary',
              leftIcon ? 'pl-10' : undefined,
              unitAffix ? 'pr-20 tabular-clinical' : undefined,
              className
            )}
            {...props}
          />

          {unitAffix && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2 rounded-control border border-border bg-canvas px-2 py-1 font-mono text-meta text-muted"
            >
              {unitAffix}
            </span>
          )}
        </div>

        {helperText && (
          <p id={helperId} className="font-sans text-meta text-muted">
            {helperText}
          </p>
        )}

        {error && (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-2 font-sans text-meta text-warning-ink"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-warning-ink" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
