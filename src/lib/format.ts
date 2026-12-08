// Dates as a visitor in Veneto reads them, whatever the time zone of the build or the browser.

const ZONE = "Europe/Rome";

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, dateStyle: "short" });
const time = new Intl.DateTimeFormat("it-IT", {
  timeZone: ZONE,
  hour: "2-digit",
  minute: "2-digit",
});
const weekday = new Intl.DateTimeFormat("it-IT", { timeZone: ZONE, weekday: "long" });
const dayNumber = new Intl.DateTimeFormat("it-IT", { timeZone: ZONE, day: "numeric" });
const month = new Intl.DateTimeFormat("it-IT", { timeZone: ZONE, month: "long" });
const full = new Intl.DateTimeFormat("it-IT", {
  timeZone: ZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** `2026-12-17`: the Rome day an instant falls on. */
export function romeDay(iso: string | Date): string {
  return dayKey.format(new Date(iso));
}

export function formatTime(iso: string): string {
  return time.format(new Date(iso));
}

export function formatWeekday(iso: string): string {
  return weekday.format(new Date(iso));
}

export function formatDayNumber(iso: string): string {
  return dayNumber.format(new Date(iso));
}

export function formatMonth(iso: string): string {
  return month.format(new Date(iso));
}

/** `giovedì 17 dicembre 2026`. */
export function formatFullDate(iso: string): string {
  return full.format(new Date(iso));
}

/** `ogni giovedì` → `Ogni giovedì`, for a line that opens with it. */
export function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** `Oggi`, `Domani`, or the weekday, relative to a Rome day. */
export function relativeDay(day: string, today: string): string {
  if (day === today) return "Oggi";
  const tomorrow = romeDay(new Date(Date.parse(`${today}T12:00:00Z`) + 24 * 60 * 60 * 1000));
  if (day === tomorrow) return "Domani";
  return weekday.format(new Date(`${day}T12:00:00Z`));
}
