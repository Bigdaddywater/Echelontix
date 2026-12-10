/**
 * Currency & Text Formatters for Echelontix
 */

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount).replace('NGN', '₦');
}

export function formatDate(dateString: string): string {
  try {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat('en-NG', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(d);
  } catch {
    return dateString;
  }
}

export function formatShortDate(dateString: string): { day: string; month: string } {
  try {
    const d = new Date(dateString);
    return {
      day: d.getDate().toString().padStart(2, '0'),
      month: d.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
    };
  } catch {
    return { day: '24', month: 'DEC' };
  }
}

export type EventTimeStatus = 'live' | 'upcoming' | 'past';

export function getEventTimeStatus(dateString: string, now = new Date()): EventTimeStatus {
  const eventDate = dateString.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) return 'upcoming';
  const [year, month, day] = eventDate.split('-').map(Number);
  const parsedEventDate = new Date(year, month - 1, day);
  if (
    parsedEventDate.getFullYear() !== year ||
    parsedEventDate.getMonth() !== month - 1 ||
    parsedEventDate.getDate() !== day
  ) {
    return 'upcoming';
  }

  const today = [
    now.getFullYear(),
    (now.getMonth() + 1).toString().padStart(2, '0'),
    now.getDate().toString().padStart(2, '0'),
  ].join('-');

  if (eventDate < today) return 'past';
  if (eventDate === today) return 'live';
  return 'upcoming';
}

export function isEventPast(dateString: string, now = new Date()): boolean {
  return getEventTimeStatus(dateString, now) === 'past';
}

export function getTimeRemaining(targetDateStr: string) {
  const total = Date.parse(targetDateStr) - Date.now();
  if (total <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPassed: true };
  }
  const seconds = Math.floor((total / 1000) % 60);
  const minutes = Math.floor((total / 1000 / 60) % 60);
  const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
  const days = Math.floor(total / (1000 * 60 * 60 * 24));

  return { days, hours, minutes, seconds, isPassed: false };
}
