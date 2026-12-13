import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ru } from "date-fns/locale";

export function toDateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function toMonthKey(date: Date): string {
  return format(date, "yyyy-MM");
}

export function parseDateKey(key: string): Date {
  return parseISO(`${key}T00:00:00`);
}

export function formatHumanDate(date: Date): string {
  return format(date, "d MMMM yyyy, EEEE", { locale: ru });
}

export function formatShortDate(date: Date): string {
  return format(date, "d MMM", { locale: ru });
}

export function formatTime(time: string | null): string {
  if (!time) return "Без времени";
  return time.slice(0, 5);
}

export function getWeekDays(anchor: Date): Date[] {
  const start = startOfWeek(anchor, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getMonthGrid(anchor: Date): Date[] {
  const start = startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(anchor), { weekStartsOn: 1 });
  const days: Date[] = [];
  let cur = start;
  while (cur <= end) {
    days.push(cur);
    cur = addDays(cur, 1);
  }
  return days;
}

export function isToday(date: Date): boolean {
  return isSameDay(date, new Date());
}

export function sameMonth(a: Date, b: Date): boolean {
  return isSameMonth(a, b);
}

export function nowTimeHHmm(): string {
  return format(new Date(), "HH:mm");
}
