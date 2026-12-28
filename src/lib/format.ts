export type Lang = 'tr' | 'en';
const marks = { tr: { group: '.', dec: ',' }, en: { group: ',', dec: '.' } } as const;

const grouped = (int: string, mark: string) => int.replace(/\B(?=(\d{3})+$)/g, mark);

export function fmt(value: number, decimals: number, lang: Lang): string {
  const m = marks[lang];
  // Rounds on the decimal digits, so 1.005 becomes 1.01 and not 1.00.
  const rounded = Number(Math.round(Number(value + `e${decimals}`)) + `e-${decimals}`);
  const [int = '0', dec] = (Number.isFinite(rounded) ? rounded : value).toFixed(decimals).split('.');
  return grouped(int, m.group) + (dec ? m.dec + dec : '');
}

/** Keeps what the user typed as digits with at most one decimal mark: "1.500,5" (tr) -> "1500.5". */
export function parseAmount(text: string, previous: string, lang: Lang): string {
  const m = marks[lang];
  // The keypad of a phone in another language types the other mark; at the end of the text it means "decimal".
  let t = text;
  if (t.endsWith(m.group) && t.length > display(previous, lang).length) t = t.slice(0, -1) + m.dec;
  t = t.split(m.group).join('').replace(m.dec, '.').replace(/[^\d.]/g, '');
  const dot = t.indexOf('.');
  let int = dot < 0 ? t : t.slice(0, dot);
  const dec = dot < 0 ? null : t.slice(dot + 1).replace(/\./g, '').slice(0, 2);
  int = int.replace(/^0+(?=\d)/, '').slice(0, 9);
  if (dec === null) return int;
  return `${int || '0'}.${dec}`;
}

/** The raw amount as shown in the box, with grouping. */
export function display(raw: string, lang: Lang): string {
  const [int = '', dec] = raw.split('.');
  return grouped(int, marks[lang].group) + (dec === undefined ? '' : marks[lang].dec + dec);
}

/** Clock in Istanbul (UTC+3 all year), whatever the phone's zone is. */
export function clock(ms: number): string {
  return new Date(ms + 3 * 3600_000).toISOString().slice(11, 16);
}

const months = {
  tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
export function day(ms: number, lang: Lang): string {
  const d = new Date(ms + 3 * 3600_000);
  return `${d.getUTCDate()} ${months[lang][d.getUTCMonth()]}`;
}

const weekdays = {
  tr: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
export const weekday = (index: number, lang: Lang) => weekdays[lang][index] ?? '';
export const weekdayOf = (ms: number, lang: Lang) => weekday(new Date(ms + 3 * 3600_000).getUTCDay(), lang);

export const isToday = (ms: number, now = Date.now()) => Math.floor((ms + 3 * 3600_000) / 86_400_000) === Math.floor((now + 3 * 3600_000) / 86_400_000);

/** True when `current` is older than `required`. Empty or unreadable requirement never blocks. */
export function isOlder(current: string, required: string): boolean {
  if (!/^\d+(\.\d+)*$/.test(required)) return false;
  const a = current.split('.').map(Number), b = required.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d < 0;
  }
  return false;
}

/** "2026-12-23" in the phone's time zone. */
export function dayKey(at: number): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Search key: case and Turkish letters make no difference ("çeyrek" = "CEYREK"). */
export const plain = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
