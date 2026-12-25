/** Reads the opening hours written in the site's admin panel and says whether the shop is open right now. */
type Hours = { label: string; value: string };
export type ShopState =
  | { open: true; from: string; to: string; minutesLeft: number; progress: number }
  | { open: false; opens: { inDays: number; weekday: number; at: string } };

const DAYS = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];

function daysOf(label: string): number[] {
  const l = label.trim().toLocaleLowerCase('tr-TR');
  if (l === 'hafta içi') return [1, 2, 3, 4, 5];
  if (l === 'hafta sonu') return [6, 0];
  if (l === 'her gün') return [0, 1, 2, 3, 4, 5, 6];
  const [a, b] = l.split(/\s*[-–]\s*/).map(d => DAYS.indexOf(d));
  if (a === undefined || a < 0 || b === -1) return [];
  if (b === undefined) return [a];
  const out = [a];
  for (let d = a; d !== b; ) out.push((d = (d + 1) % 7));
  return out;
}
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

/** null when the hours cannot be read, or on a summer evening, when only the shop knows if the longer hours have started. */
export function shopState(hours: Hours[], now: number): ShopState | null {
  const week: ({ from: string; to: string } | undefined)[] = [];
  for (const h of hours) {
    const m = /^(\d\d:\d\d)\s*[-–]\s*(\d\d:\d\d)$/.exec(h.value.trim());
    if (m) for (const d of daysOf(h.label)) week[d] = { from: m[1]!, to: m[2]! };
  }
  if (!week.some(Boolean)) return null;
  const t = new Date(now + 3 * 3600_000); // Istanbul
  const today = t.getUTCDay(), at = t.getUTCHours() * 60 + t.getUTCMinutes();
  const h = week[today];
  if (h) {
    const from = minutes(h.from), to = minutes(h.to);
    if (at >= from && at < to) return { open: true, ...h, minutesLeft: to - at, progress: (at - from) / (to - from) };
    if (at >= to && [5, 6, 7, 8].includes(t.getUTCMonth()) && hours.some(x => /yaz/i.test(x.label))) return null;
    if (at < from) return { open: false, opens: { inDays: 0, weekday: today, at: h.from } };
  }
  for (let i = 1; i <= 7; i++) {
    const next = week[(today + i) % 7];
    if (next) return { open: false, opens: { inDays: i, weekday: (today + i) % 7, at: next.from } };
  }
  return null;
}
