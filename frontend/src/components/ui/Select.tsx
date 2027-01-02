import React, { useId } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { AlertCircle, Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export interface SelectProps {
  readonly id?: string;
  readonly label: string;
  readonly options: readonly SelectOption[];
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onValueChange?: (value: string) => void;
  readonly placeholder?: string;
  readonly helperText?: string;
  readonly error?: string;
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly className?: string;
}

export const Select: React.FC<SelectProps> = ({
  id,
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Select an option...',
  helperText,
  error,
  required,
  disabled,
  className,
}) => {
  const generatedId = useId();
  const triggerId = id ?? `hx-select-${generatedId}`;
  const labelId = `${triggerId}-label`;
  const helperId = `${triggerId}-help`;
  const errorId = `${triggerId}-error`;

  const describedByIds: string[] = [];
  if (helperText) describedByIds.push(helperId);
  if (error) describedByIds.push(errorId);

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label id={labelId} htmlFor={triggerId} className="font-sans text-label text-ink">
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

      <SelectPrimitive.Root
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        disabled={disabled}
        required={required}
      >
        <SelectPrimitive.Trigger
          id={triggerId}
          aria-labelledby={labelId}
          aria-required={required || undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={describedByIds.length > 0 ? describedByIds.join(' ') : undefined}
          className={cn(
            'inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-control border bg-surface px-4 py-2 text-left font-sans text-body text-ink',
            'transition-colors duration-[180ms]',
            'focus:border-primary',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
            'disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted',
            'data-[placeholder]:text-muted',
            error
              ? 'border-warning-ink bg-warning-surface text-warning-ink'
              : 'border-border hover:border-primary'
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon asChild>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>

        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={4}
            className="z-dropdown max-h-64 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-control border border-border bg-surface shadow-card"
          >
            <SelectPrimitive.Viewport className="p-1">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className={cn(
                    'relative flex min-h-[44px] cursor-pointer select-none items-center rounded-control py-2 pl-8 pr-3 font-sans text-label text-ink outline-none',
                    'focus:bg-canvas focus:text-primary',
                    'data-[disabled]:pointer-events-none data-[disabled]:opacity-50'
                  )}
                >
                  <span className="absolute left-2 flex h-4 w-4 items-center justify-center">
                    <SelectPrimitive.ItemIndicator>
                      <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                    </SelectPrimitive.ItemIndicator>
                  </span>
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>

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
};
