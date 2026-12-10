import type { EventItem } from '../types';

export function getEventPath(event: Pick<EventItem, 'id' | 'slug'>): string {
  const identifier = (event.slug || event.id || '').trim();
  return `/events/${encodeURIComponent(identifier)}`;
}

export function getEventShareUrl(event: Pick<EventItem, 'id' | 'slug'>): string {
  const path = getEventPath(event);
  if (typeof window === 'undefined' || !window.location?.origin) {
    return path;
  }
  return `${window.location.origin}${path}`;
}

export function extractEventIdentifierFromLocation(
  pathname: string,
  search = ''
): string | null {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const match = normalizedPath.match(/^\/(?:events|event|event-details)\/([^/?#]+)$/i);
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }

  if (search) {
    const params = new URLSearchParams(search);
    const paramId = params.get('eventId') || params.get('event');
    if (paramId && paramId.trim()) {
      return paramId.trim();
    }
  }

  return null;
}

export function extractEventIdFromSlug(identifier: string): string {
  const trimmed = identifier.trim();
  if (!trimmed) return '';
  if (/^\d+$/.test(trimmed)) return trimmed;
  const trailingNumericMatch = trimmed.match(/-(\d+)$/);
  if (trailingNumericMatch && trailingNumericMatch[1]) {
    return trailingNumericMatch[1];
  }
  return trimmed;
}

export function findEventByIdentifier(
  events: EventItem[],
  identifier: string | null
): EventItem | undefined {
  if (!identifier) return undefined;
  const trimmed = identifier.trim();
  if (!trimmed) return undefined;

  const lower = trimmed.toLowerCase();
  const extractedId = extractEventIdFromSlug(trimmed);

  return (
    events.find((ev) => ev.id === trimmed) ||
    events.find((ev) => ev.slug === trimmed) ||
    events.find((ev) => ev.slug.toLowerCase() === lower) ||
    events.find((ev) => ev.id === extractedId)
  );
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}
