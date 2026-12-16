import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind utility classes while resolving conflicting utilities.
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export default cn;
