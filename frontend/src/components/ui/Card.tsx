import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { observeCardEntrance } from '@/lib/motion';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly elevated?: boolean;
  readonly clickable?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, elevated: _elevated = false, clickable = false, ...props }, ref) => {
    const localRef = useRef<HTMLDivElement | null>(null);

    const setRefs = (node: HTMLDivElement | null) => {
      localRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    };

    useEffect(() => {
      const node = localRef.current;
      if (!node) return;
      return observeCardEntrance(node);
    }, []);

    return (
      <div
        ref={setRefs}
        className={cn(
          'min-w-0 rounded-card border border-border bg-surface text-ink shadow-card',
          clickable && 'relative hx-card-clickable hover:border-primary',
          className
        )}
        {...props}
      />
    );
  }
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
          'p-6 pb-4',
          divided && 'border-b border-border',
          !hasStructuredProps && 'flex flex-col space-y-2',
          className
        )}
        {...props}
      >
        {hasStructuredProps ? (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 flex-wrap items-center gap-3">
                {icon && (
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-border bg-canvas text-primary"
                  >
                    {icon}
                  </span>
                )}
                {title !== undefined && <CardTitle as={titleAs}>{title}</CardTitle>}
              </div>
              {action && <div className="flex max-w-full flex-wrap items-center gap-2">{action}</div>}
            </div>
            {description !== undefined && (
              <CardDescription className={icon ? 'pl-[52px]' : undefined}>
                {description}
              </CardDescription>
            )}
            {children}
          </div>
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
        'min-w-0 break-words font-display text-ink',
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
