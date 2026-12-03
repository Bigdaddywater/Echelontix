const FALLBACK_EVENT_IMAGE =
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1000&auto=format&fit=crop';

/**
 * Resolves relative backend upload paths, Cloudinary URLs, and data URLs
 * into a displayable image URL.
 */
export const getProcessedImageUrl = (picturePath?: string | null): string => {
  if (!picturePath || !picturePath.trim()) {
    return FALLBACK_EVENT_IMAGE;
  }

  const trimmed = picturePath.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }

  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
  if (!apiUrl) {
    return FALLBACK_EVENT_IMAGE;
  }

  return `${apiUrl}/${trimmed.replace(/^\//, '')}`;
};
