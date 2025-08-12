import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Ensures an image URL is properly formatted for display
 * This handles cases where the image URL might be stored with different prefixes in the database
 */
export function formatImageUrl(url: string | null | undefined): string {
  if (!url) return '';
  
  // If it's already an absolute URL (starts with http:// or https://)
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // If it's a relative URL but doesn't start with a slash
  if (!url.startsWith('/')) {
    return `/${url}`;
  }
  
  return url;
}
