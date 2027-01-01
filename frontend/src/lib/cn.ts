import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': ['text-display', 'text-heading', 'text-body', 'text-label', 'text-meta'],
      rounded: ['rounded-control', 'rounded-card'],
      shadow: ['shadow-card'],
    },
  },
});

/**
 * Merges conditional Tailwind CSS class names cleanly while preserving custom design tokens.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
