const DAY_MS = 86400000;

function dateAtLocalMidnight(value) {
  if (value instanceof Date) return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const [year, month, day] = String(value).split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** For Feb 29, use Feb 28 in non-leap years. */
export function occurrenceInYear(month, day, year) {
  if (month === 2 && day === 29 && !isLeapYear(year)) return new Date(year, 1, 28);
  return new Date(year, month - 1, day);
}

export function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

/**
 * Calculates the next upcoming occurrence and the age/anniversary number.
 * For birthdays the anniversary is age; for other events it is years since
 * the original date. Feb 29 anniversaries are observed on Feb 28 in common years.
 */
export function getEventTiming(event, today = new Date()) {
  const now = dateAtLocalMidnight(today);
  const original = dateAtLocalMidnight(event.date);
  let next = occurrenceInYear(original.getMonth() + 1, original.getDate(), now.getFullYear());
  if (next < now) next = occurrenceInYear(original.getMonth() + 1, original.getDate(), now.getFullYear() + 1);

  const daysLeft = Math.round((next - now) / DAY_MS);
  const anniversary = next.getFullYear() - original.getFullYear();
  return { nextDate: next, daysLeft, anniversary };
}

export function formatDate(date) {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

export function daysLabel(days) {
  if (days === 0) return 'сегодня';
  if (days === 1) return 'завтра';
  return `через ${days} ${pluralRu(days, ['день', 'дня', 'дней'])}`;
}

export function pluralRu(n, forms) {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

export function anniversaryLabel(event, anniversary) {
  if (event.type === 'birthday') return `${anniversary} ${pluralRu(anniversary, ['год', 'года', 'лет'])}`;
  return anniversary > 0 ? `${anniversary}-я годовщина` : 'первое событие';
}