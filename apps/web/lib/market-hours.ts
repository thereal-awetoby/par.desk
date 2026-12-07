// US stock market regular hours (NYSE and Nasdaq): 9:30 AM to 4:00 PM New York time on
// weekdays, minus exchange holidays, with a 1:00 PM close on a few days. Holidays and early
// closes are worked out from the NYSE's rules, so every year is covered. A closure the NYSE
// announces at short notice, such as a national day of mourning, isn't known here.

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

/** Day of the week, 0 for Sunday. */
function weekday({ y, m, d }: Day): number {
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** The nth given weekday of a month, or with n = -1 the last one. */
function nthWeekday(y: number, m: number, wd: number, n: number): Day {
  if (n > 0) return { y, m, d: 1 + ((wd - weekday({ y, m, d: 1 }) + 7) % 7) + (n - 1) * 7 };
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { y, m, d: last - ((weekday({ y, m, d: last }) - wd + 7) % 7) };
}

/** Easter Sunday in the Gregorian calendar (the anonymous Gregorian algorithm). */
function easter(y: number): Day {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return { y, m: Math.floor(n / 31), d: (n % 31) + 1 };
}

/** A fixed-date holiday that falls on a weekend is taken on the Friday before or the Monday after. */
function observed(day: Day): Day {
  const wd = weekday(day);
  return wd === 6 ? addDays(day, -1) : wd === 0 ? addDays(day, 1) : day;
}

export interface MarketCalendar {
  /** Days the market is shut, as YYYY-MM-DD. */
  holidays: Set<string>;
  /** Days it closes at 1:00 PM New York time. */
  earlyCloses: Set<string>;
}

const calendars = new Map<number, MarketCalendar>();

/** A year's NYSE holidays and early closes, from the exchange's rules. */
export function marketCalendar(y: number): MarketCalendar {
  const held = calendars.get(y);
  if (held) return held;
  const thanksgiving = nthWeekday(y, 11, 4, 4);
  const holidays = new Set(
    [
      // New Year's Day; when it's a Saturday the NYSE stays open the Friday before, the year's last day.
      ...(weekday({ y, m: 1, d: 1 }) === 6 ? [] : [observed({ y, m: 1, d: 1 })]),
      nthWeekday(y, 1, 1, 3), // Martin Luther King Jr. Day, third Monday of January
      nthWeekday(y, 2, 1, 3), // Washington's Birthday, third Monday of February
      addDays(easter(y), -2), // Good Friday
      nthWeekday(y, 5, 1, -1), // Memorial Day, last Monday of May
      ...(y >= 2022 ? [observed({ y, m: 6, d: 19 })] : []), // Juneteenth
      observed({ y, m: 7, d: 4 }), // Independence Day
      nthWeekday(y, 9, 1, 1), // Labor Day, first Monday of September
      thanksgiving, // fourth Thursday of November
      observed({ y, m: 12, d: 25 }), // Christmas Day
    ].map(key),
  );
  // 1:00 PM closes: the day before Independence Day, the day after Thanksgiving and Christmas Eve,
  // when each is a weekday the market is open.
  const earlyCloses = new Set(
    [{ y, m: 7, d: 3 }, addDays(thanksgiving, 1), { y, m: 12, d: 24 }]
      .filter((day) => weekday(day) >= 1 && weekday(day) <= 5 && !holidays.has(key(day)))
      .map(key),
  );
  const cal = { holidays, earlyCloses };
  calendars.set(y, cal);
  return cal;
}

function isTradingDay(day: Day): boolean {
  const wd = weekday(day);
  return wd !== 0 && wd !== 6 && !marketCalendar(day.y).holidays.has(key(day));
}

function hoursOf(day: Day): { open: number; close: number } {
  return { open: nyTime(day, 9, 30), close: nyTime(day, marketCalendar(day.y).earlyCloses.has(key(day)) ? 13 : 16, 0) };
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

/**
 * Where the gold market stands. Spot gold trades around the clock on weekdays and is shut from
 * Friday 5:00 PM until Sunday 6:00 PM New York time. Short breaks on weekdays and holiday
 * closures aren't counted, so a gap can read as open when gold is briefly shut.
 */
export function goldMarketSession(now: number = Date.now()): MarketSession {
  const today = nyParts(now);
  // The Friday on or before today starts the weekend closure that matters.
  const friday = addDays(today, -((weekday(today) - 5 + 7) % 7));
  const close = nyTime(friday, 17, 0);
  const reopen = nyTime(addDays(friday, 2), 18, 0);
  const nextFriday = addDays(friday, 7);
  if (now >= reopen) {
    return { open: true, lastClose: close, nextOpen: nyTime(addDays(nextFriday, 2), 18, 0), closesAt: nyTime(nextFriday, 17, 0) };
  }
  if (now >= close) return { open: false, lastClose: close, nextOpen: reopen, closesAt: null };
  return { open: true, lastClose: nyTime(addDays(friday, -7), 17, 0), nextOpen: reopen, closesAt: close };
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
