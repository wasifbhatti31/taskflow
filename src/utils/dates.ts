const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}

/** Returns a local YYYY-MM-DD date for a Date object. */
export function toDateOnly(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayDateOnly(): string {
  return toDateOnly(new Date());
}

export function addDaysDateOnly(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateOnly(date);
}

/**
 * Parses a YYYY-MM-DD value. Returns the same normalized value when it is a
 * real calendar date, otherwise null.
 */
export function parseDateOnly(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function formatDueDate(value: string | null): string {
  const parsed = parseDateOnly(value);
  if (!parsed) return 'No deadline';

  const [year, month, day] = parsed.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function isOverdue(value: string | null): boolean {
  const parsed = parseDateOnly(value);
  if (!parsed) return false;
  return parsed < todayDateOnly();
}

export function isDueToday(value: string | null): boolean {
  return parseDateOnly(value) === todayDateOnly();
}

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const day = date.getDate();
  const month = MONTHS[date.getMonth()];
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}
