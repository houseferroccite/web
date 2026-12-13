import type { Task } from "./types";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function formatIcsDate(date: string, time: string | null): string {
  const [y, m, d] = date.split("-");
  if (!time) return `${y}${m}${d}`;
  const [hh, mm] = time.slice(0, 5).split(":");
  return `${y}${m}${d}T${hh}${mm}00`;
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

export function taskToIcs(task: Task): string {
  const uid = `${task.id}@pulseplan`;
  const dtStart = formatIcsDate(task.due_date, task.due_time);
  const dtEnd = task.due_time
    ? formatIcsDate(task.due_date, addMinutesToTime(task.due_time, 30))
    : formatIcsDate(task.due_date, null);
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const allDay = !task.due_time;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PulsePlan//Web//RU",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    allDay ? `DTSTART;VALUE=DATE:${dtStart}` : `DTSTART:${dtStart}`,
    allDay ? `DTEND;VALUE=DATE:${dtEnd}` : `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcs(task.title)}`,
    `DESCRIPTION:${escapeIcs(task.notes || "PulsePlan task")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

function addMinutesToTime(time: string, minutes: number): string {
  const [hh, mm] = time.slice(0, 5).split(":").map(Number);
  const total = hh * 60 + mm + minutes;
  const h = Math.floor(((total % (24 * 60)) + 24 * 60) % (24 * 60) / 60);
  const m = ((total % 60) + 60) % 60;
  return `${pad(h)}:${pad(m)}`;
}

export function downloadTaskIcs(task: Task) {
  const blob = new Blob([taskToIcs(task)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${task.title.replace(/[^a-zA-Zа-яА-Я0-9-_ ]/g, "").slice(0, 40) || "task"}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function googleCalendarUrl(task: Task): string {
  const start = formatIcsDate(task.due_date, task.due_time);
  const end = task.due_time ? formatIcsDate(task.due_date, addMinutesToTime(task.due_time, 30)) : formatIcsDate(task.due_date, null);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: task.title,
    details: task.notes || "Создано в PulsePlan",
    dates: `${start}/${end}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
