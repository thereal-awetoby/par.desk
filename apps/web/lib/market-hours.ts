// US stock market regular hours (NYSE and Nasdaq): 9:30 AM to 4:00 PM New York time on
// weekdays, minus exchange holidays, with a 1:00 PM close on a few days. Holidays and early
// closes are from the NYSE calendar for 2026 and 2027; other years count weekdays only.

const HOLIDAYS = new Set([
  "2026-01-01", "2026-01-19", "2026-02-16", "2026-04-03", "2026-05-25", "2026-06-19",
  "2026-07-03", "2026-09-07", "2026-11-26", "2026-12-25",
  "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18",
  "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24",
]);
const EARLY_CLOSES = new Set(["2026-11-27", "2026-12-24", "2027-11-26"]);

const ZONE = "America/New_York";
const DAY_MS = 24 * 60 * 60 * 1000;

/** Where the US market stands at a moment. All times are epoch milliseconds. */
export interface MarketSession {
  open: boolean;
  /** Close of the most recent session that has ended. */
  lastClose: number;
  /** Open of the next session; while open, the open of the one after it. */
  nextOpen: number;
  /** When the current session closes, while open. */
  closesAt: number | null;
}

type Day = { y: number; m: number; d: number };

const partsFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: ZONE, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23",
});

/** New York calendar date and time of a moment. */
function nyParts(ms: number): Day & { hh: number; mm: number } {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, hh: +p.hour % 24, mm: +p.minute };
}

/** The moment it is hh:mm in New York on a given day. */
function nyTime({ y, m, d }: Day, hh: number, mm: number): number {
  const want = Date.UTC(y, m - 1, d, hh, mm);
  let t = want + 5 * 60 * 60 * 1000; // New York is 4 or 5 hours behind UTC
  for (let i = 0; i < 2; i++) {
    const p = nyParts(t);
    t += want - Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm);
  }
  return t;
}

function addDays({ y, m, d }: Day, n: number): Day {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

function key({ y, m, d }: Day): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function isTradingDay(day: Day): boolean {
  const wd = new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay();
  return wd !== 0 && wd !== 6 && !HOLIDAYS.has(key(day));
}

function hoursOf(day: Day): { open: number; close: number } {
  return { open: nyTime(day, 9, 30), close: nyTime(day, EARLY_CLOSES.has(key(day)) ? 13 : 16, 0) };
}

/** Sessions of the trading days from `day` stepping by `dir`, the start day included. */
function* sessions(day: Day, dir: 1 | -1): Generator<{ open: number; close: number }> {
  for (let i = 0; i < 400; i++) {
    const d = addDays(day, i * dir);
    if (isTradingDay(d)) yield hoursOf(d);
  }
}

function first<T>(it: Iterable<T>, ok: (x: T) => boolean): T {
  for (const x of it) if (ok(x)) return x;
  throw new Error("No US market session found");
}

export function usMarketSession(now: number = Date.now()): MarketSession {
  const today = nyParts(now);
  const last = first(sessions(today, -1), (s) => s.close <= now);
  const next = first(sessions(today, 1), (s) => s.open > now);
  const current = first(sessions(today, -1), (s) => s.open <= now);
  const open = current.close > now;
  return { open, lastClose: last.close, nextOpen: next.open, closesAt: open ? current.close : null };
}

/** Every stretch the market was shut between two sessions, from a close to the next open,
 *  for closes from `from` up to `to`. */
export function closedStretches(from: number, to: number): { close: number; open: number }[] {
  const out: { close: number; open: number }[] = [];
  let day = nyParts(from);
  for (let i = 0; i < 120; i++) {
    const s = first(sessions(day, 1), () => true);
    if (s.close > to) break;
    const next = first(sessions(nyParts(s.close + DAY_MS / 2), 1), (x) => x.open > s.close);
    if (s.close >= from && next.open <= to) out.push({ close: s.close, open: next.open });
    day = nyParts(next.open);
  }
  return out;
}

const dayFmt = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, weekday: "long" });
const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, hour: "numeric", minute: "2-digit" });

/** "Friday", or "today" for the current New York date. */
export function nyDayName(ms: number, now: number = Date.now()): string {
  return key(nyParts(ms)) === key(nyParts(now)) ? "today" : dayFmt.format(new Date(ms));
}

/** "9:30 AM ET" */
export function nyClock(ms: number): string {
  return `${timeFmt.format(new Date(ms))} ET`;
}
