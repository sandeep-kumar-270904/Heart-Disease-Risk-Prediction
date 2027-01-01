import React from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly elevated?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, elevated: _elevated = false, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-card border border-border bg-surface text-ink shadow-card',
        className
      )}
      {...props}
    />
  )
);
Card.displayName = 'Card';

export interface CardHeaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  readonly icon?: React.ReactNode;
  readonly title?: React.ReactNode;
  readonly titleAs?: 'h1' | 'h2' | 'h3' | 'h4';
  readonly description?: React.ReactNode;
  readonly action?: React.ReactNode;
  readonly divided?: boolean;
}

export const CardHeader = React.forwardRef<HTMLDivElement, CardHeaderProps>(
  (
    {
      className,
      icon,
      title,
      titleAs = 'h2',
      description,
      action,
      divided = true,
      children,
      ...props
    },
    ref
  ) => {
    const hasStructuredProps = title !== undefined || icon !== undefined || description !== undefined;

    return (
      <div
        ref={ref}
        className={cn(
          'flex items-start justify-between gap-4 p-6 pb-4',
          divided && 'border-b border-border',
          !hasStructuredProps && 'flex-col items-stretch space-y-2',
          className
        )}
        {...props}
      >
        {hasStructuredProps ? (
          <>
            <div className="flex min-w-0 items-start gap-3">
              {icon && (
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-border bg-canvas text-primary"
                >
                  {icon}
                </span>
              )}
              <div className="min-w-0 space-y-1">
                {title !== undefined && <CardTitle as={titleAs}>{title}</CardTitle>}
                {description !== undefined && <CardDescription>{description}</CardDescription>}
                {children}
              </div>
            </div>
            {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
          </>
        ) : (
          children
        )}
      </div>
    );
  }
);
CardHeader.displayName = 'CardHeader';

export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  readonly as?: 'h1' | 'h2' | 'h3' | 'h4';
}

export const CardTitle = React.forwardRef<HTMLHeadingElement, CardTitleProps>(
  ({ as: Heading = 'h3', className, children, ...props }, ref) => (
    <Heading
      ref={ref}
      className={cn(
        'font-display text-ink',
        Heading === 'h1' ? 'text-display' : 'text-heading',
        className
      )}
      {...props}
    >
      {children}
    </Heading>
  )
);
CardTitle.displayName = 'CardTitle';

export const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('font-sans text-label text-muted', className)} {...props} />
));
CardDescription.displayName = 'CardDescription';

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('p-6 pt-4', className)} {...props} />
  )
);
CardContent.displayName = 'CardContent';

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'flex items-center justify-between gap-4 rounded-b-card border-t border-border bg-canvas px-6 py-4',
        className
      )}
      {...props}
    />
  )
);
CardFooter.displayName = 'CardFooter';
