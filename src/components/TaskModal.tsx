"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, Download, X } from "lucide-react";
import type { Category, Task } from "@/lib/types";
import { CATEGORIES, REMINDER_OPTIONS } from "@/lib/constants";
import { downloadTaskIcs, googleCalendarUrl } from "@/lib/icsExport";

type Props = {
  open: boolean;
  task: Task | null;
  defaultDate: string;
  onClose: () => void;
  onSave: (payload: Partial<Task> & { title: string; due_date: string; category: Category }) => Promise<void>;
};

export function TaskModal({ open, task, defaultDate, onClose, onSave }: Props) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [dueDate, setDueDate] = useState(defaultDate);
  const [dueTime, setDueTime] = useState("");
  const [category, setCategory] = useState<Category>("personal");
  const [reminder, setReminder] = useState(-1);
  const [syncCalendar, setSyncCalendar] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (task) {
      setTitle(task.title);
      setNotes(task.notes);
      setDueDate(task.due_date);
      setDueTime(task.due_time ? task.due_time.slice(0, 5) : "");
      setCategory(task.category);
      setReminder(task.reminder_minutes);
      setSyncCalendar(task.sync_calendar);
    } else {
      setTitle("");
      setNotes("");
      setDueDate(defaultDate);
      setDueTime("");
      setCategory("personal");
      setReminder(-1);
      setSyncCalendar(false);
    }
  }, [open, task, defaultDate]);

  if (!open) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    await onSave({
      title: title.trim(),
      notes,
      due_date: dueDate,
      due_time: dueTime ? `${dueTime}:00` : null,
      category,
      reminder_minutes: reminder,
      sync_calendar: syncCalendar,
    } as Partial<Task> & { title: string; due_date: string; category: Category });
    setBusy(false);
  }

  const previewTask: Task = {
    id: task?.id ?? "preview",
    user_id: task?.user_id ?? "",
    title: title || "Задача",
    notes,
    due_date: dueDate,
    due_time: dueTime ? `${dueTime}:00` : null,
    category,
    is_done: false,
    reminder_minutes: reminder,
    sync_calendar: syncCalendar,
    calendar_event_id: null,
    completed_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-6">
      <form onSubmit={submit} className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-borderSoft dark:border-slate-700 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-borderSoft dark:border-slate-700 sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
          <h2 className="font-semibold text-lg">{task ? "Редактировать задачу" : "Новая задача"}</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600" aria-label="Закрыть"><X size={20} /></button>
        </div>

        <div className="p-5 space-y-4">
          <label className="block text-sm font-medium">
            Название
            <input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Что нужно сделать?" required autoFocus />
          </label>

          <label className="block text-sm font-medium">
            Заметка
            <textarea className="input mt-1 min-h-[76px]" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Детали, ссылки, контекст…" />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium">
              Дата
              <input type="date" className="input mt-1" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
            </label>
            <label className="block text-sm font-medium">
              Время
              <input type="time" className="input mt-1" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
            </label>
          </div>

          <div>
            <p className="text-sm font-medium mb-2">Сфера</p>
            <div className="grid grid-cols-5 gap-2">
              {Object.entries(CATEGORIES).map(([value, meta]) => {
                const Icon = meta.icon;
                const active = category === value;
                return (
                  <button
                    type="button"
                    key={value}
                    onClick={() => setCategory(value as Category)}
                    className={`rounded-xl border p-2 flex flex-col items-center gap-1 text-[11px] transition ${active ? "border-transparent text-white" : "border-borderSoft dark:border-slate-700 text-slate-600 dark:text-slate-300"}`}
                    style={active ? { background: meta.color } : undefined}
                  >
                    <Icon size={16} />
                    <span className="truncate w-full text-center">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block text-sm font-medium">
            Напоминание
            <select className="input mt-1" value={reminder} onChange={(e) => setReminder(Number(e.target.value))}>
              {REMINDER_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-borderSoft dark:border-slate-700 p-3">
            <input type="checkbox" checked={syncCalendar} onChange={(e) => setSyncCalendar(e.target.checked)} className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            <div>
              <p className="text-sm font-medium">Синхронизировать с календарём</p>
              <p className="text-xs text-slate-500 mt-0.5">Событие будет создано в Google Calendar / Android Calendar.</p>
            </div>
          </label>

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={() => downloadTaskIcs(previewTask)}><Download size={15} />Экспорт .ics</button>
            <a className="btn-secondary" href={googleCalendarUrl(previewTask)} target="_blank" rel="noreferrer"><CalendarPlus size={15} />Google Calendar</a>
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-4 border-t border-borderSoft dark:border-slate-700 sticky bottom-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
          <button type="button" className="btn-secondary" onClick={onClose}>Отмена</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Сохранение…" : "Сохранить"}</button>
        </div>
      </form>
    </div>
  );
}
