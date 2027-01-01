/**
 * The length of a rental day, per shop. A day is 24 hours plus a return grace: "1 day = 26 hours" in the
 * console means a 2 hour grace, so a machine out at 3 pm and back at 4:30 pm the next day is 1 day.
 * Mirrors backend `rentalDaySettingsService` / `utils/rentalDays.js`. Lines with a due date are counted in
 * calendar dates, so the grace does not apply to them.
 */
export const MAX_DAY_GRACE_MINUTES = 720;
const DAY_MINUTES = 24 * 60;

export interface RentalDaySettings {
  grace_minutes: number;
  /** Back before the return date: charge only the days used. */
  only_days_used?: boolean;
  day_hours: number;
  day_length_minutes: number;
}

/** What the console edits: the whole day, in hours and minutes (24:00 up to 36:00). */
export const dayLengthParts = (graceMinutes: number): { hours: number; minutes: number } => {
  const total = DAY_MINUTES + Math.max(0, Math.min(MAX_DAY_GRACE_MINUTES, Math.floor(Number(graceMinutes) || 0)));
  return { hours: Math.floor(total / 60), minutes: total % 60 };
};

/** The grace for a typed day length, or null when it is not between 24:00 and 36:00. */
export const graceFromDayLength = (hours: unknown, minutes: unknown): number | null => {
  const h = Number(hours);
  const m = Number(minutes);
  if (!Number.isInteger(h) || !Number.isInteger(m) || m < 0 || m > 59) return null;
  const grace = h * 60 + m - DAY_MINUTES;
  return grace >= 0 && grace <= MAX_DAY_GRACE_MINUTES ? grace : null;
};

export interface ExampleMoment {
  /** 1 = the next day, 2 = the day after (the grace can run past midnight). */
  dayOffset: 1 | 2;
  minuteOfDay: number;
}

/** For the example sentence: out at 3:00 pm, 24 h + grace later is the last moment that is still 1 day. */
export const exampleMoments = (graceMinutes: number): { backBy: ExampleMoment; backLate: ExampleMoment } => {
  const grace = Math.max(0, Math.min(MAX_DAY_GRACE_MINUTES, Math.floor(Number(graceMinutes) || 0)));
  const at = (minutesAfterOutDay: number): ExampleMoment => ({
    dayOffset: minutesAfterOutDay >= DAY_MINUTES ? 2 : 1,
    minuteOfDay: minutesAfterOutDay % DAY_MINUTES,
  });
  const outMinute = 15 * 60;
  return { backBy: at(outMinute + grace), backLate: at(outMinute + grace + 60) };
};

/** Minute of the day as a clock time in the given language, e.g. "4:30 PM". */
export const clockText = (minuteOfDay: number, lng?: string): string => {
  const d = new Date(2026, 0, 1, Math.floor(minuteOfDay / 60), minuteOfDay % 60);
  return new Intl.DateTimeFormat(lng || undefined, { hour: "numeric", minute: "2-digit", hour12: true }).format(d);
};
