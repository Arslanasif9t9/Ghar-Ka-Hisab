// Numbers = simple Western (1,2,3,4). Text/mahine Urdu.

// 37300 -> "37,300"
export function money(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

// plain number as string
export function num(n: string | number): string {
  return String(n);
}

export const URDU_MONTHS = [
  'جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون',
  'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر',
];

export const URDU_WEEKDAYS = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];

// 'YYYY-MM-DD' local
export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function ymOf(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function currentYm(): string {
  return ymOf(todayStr());
}

// '2026-07-21' -> "21 جولائی"
export function dateUrdu(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${d} ${URDU_MONTHS[m - 1] ?? ''}`;
}

// '2026-07-21' -> "اتوار"
export function weekdayUrdu(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const wd = new Date(y, m - 1, d).getDay();
  return URDU_WEEKDAYS[wd];
}

// '2026-07' -> "جولائی 2026"
export function monthYearUrdu(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${URDU_MONTHS[m - 1]} ${y}`;
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}
