"use client";

import { useMemo, useState } from "react";
import { Check, Clock, Plus, Trash2, Pencil, CalendarClock, Users } from "lucide-react";
import type { MonthlyGoal, Task } from "@/lib/types";
import { CATEGORIES } from "@/lib/constants";
import { formatTime } from "@/lib/date";
import { GoalsMiniPanel } from "./GoalsMiniPanel";

type Props = {
  date: Date;
  currentUserId: string;
  tasks: Task[];
  goals: MonthlyGoal[];
  showCalendarEvents: boolean;
  onToggle: (task: Task) => void;
  onDelete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onAdd: () => void;
};

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

export function DayTimeline({ date, currentUserId, tasks, goals, showCalendarEvents, onToggle, onDelete, onEdit, onAdd }: Props) {
  const [selectedGoalStep, setSelectedGoalStep] = useState<string | null>(null);

  const timedTasks = tasks.filter((t) => t.due_time);
  const untimedTasks = tasks.filter((t) => !t.due_time);
  const upcoming = useMemo(() => {
    const now = new Date();
    return tasks
      .filter((t) => !t.is_done)
      .sort((a, b) => `${a.due_date}T${a.due_time ?? "23:59"}`.localeCompare(`${b.due_date}T${b.due_time ?? "23:59"}`))
      .slice(0, 4);
  }, [tasks]);

  const dayStats = {
    done: tasks.filter((t) => t.is_done).length,
    total: tasks.length,
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4">
      <div className="space-y-4">
        <div className="card p-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Прогресс дня</p>
            <p className="text-xl font-semibold">{dayStats.total === 0 ? "Нет задач" : `${dayStats.done} из ${dayStats.total} выполнено`}</p>
          </div>
          <div className="relative h-14 w-14">
            <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="3" />
              <circle
                cx="18" cy="18" r="15.9" fill="none" stroke="url(#ring)" strokeWidth="3" strokeLinecap="round"
                strokeDasharray={`${dayStats.total === 0 ? 0 : (dayStats.done / dayStats.total) * 100} 100`}
              />
              <defs>
                <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#4F46E5" />
                  <stop offset="100%" stopColor="#14B8A6" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold">
              {dayStats.total === 0 ? "—" : `${Math.round((dayStats.done / dayStats.total) * 100)}%`}
            </span>
          </div>
        </div>

        <div className="card p-3 md:p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Таймлайн дня</h3>
            <button className="btn-secondary !py-2 !px-3 text-xs" onClick={onAdd}><Plus size={14} />Добавить</button>
          </div>

          {untimedTasks.length > 0 && (
            <div className="mb-4 space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Весь день</p>
              {untimedTasks.map((task) => <TaskRow key={task.id} task={task} currentUserId={currentUserId} onToggle={onToggle} onDelete={onDelete} onEdit={onEdit} />)}
            </div>
          )}

          <div className="relative pl-16">
            <div className="absolute left-[52px] top-0 bottom-0 w-px bg-slate-200 dark:bg-slate-700" />
            {HOURS.map((hour) => {
              const hourTasks = timedTasks.filter((t) => Number((t.due_time ?? "00:00").slice(0, 2)) === hour);
              return (
                <div key={hour} className="relative flex items-start gap-3 min-h-[52px]">
                  <div className="absolute -left-16 w-11 pt-2 text-xs text-slate-400 tabular-nums">{String(hour).padStart(2, "0")}:00</div>
                  <div className="flex-1 space-y-2 py-1.5">
                    {hourTasks.length === 0 ? (
                      <div className="h-6" />
                    ) : (
                      hourTasks.map((task) => <TaskRow key={task.id} task={task} currentUserId={currentUserId} onToggle={onToggle} onDelete={onDelete} onEdit={onEdit} />)
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {tasks.length === 0 && (
            <div className="text-center py-10">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-accentIndigo flex items-center justify-center mb-3">
                <CalendarClock size={22} />
              </div>
              <p className="font-medium">День свободен</p>
              <p className="text-sm text-slate-500 mt-1">Добавьте задачу, чтобы начать планировать.</p>
              <button className="btn-primary mt-4" onClick={onAdd}><Plus size={16} />Новая задача</button>
            </div>
          )}
        </div>

        {showCalendarEvents && (
          <div className="card p-4">
            <h3 className="font-semibold mb-2">События Google Календаря</h3>
            <p className="text-sm text-slate-500">
              Подключите Google Calendar OAuth в настройках Supabase Auth. События дня будут отображаться здесь вместе с задачами.
            </p>
            <a
              className="btn-secondary mt-3"
              href="https://calendar.google.com/calendar/u/0/r"
              target="_blank"
              rel="noreferrer"
            >
              Открыть Google Calendar
            </a>
          </div>
        )}
      </div>

      <aside className="space-y-4">
        <div className="card p-4">
          <h3 className="font-semibold mb-3">Ближайшие напоминания</h3>
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500">Напоминаний нет — всё под контролем.</p>
          ) : (
            <div className="space-y-3">
              {upcoming.map((task) => {
                const cat = CATEGORIES[task.category];
                return (
                  <div key={task.id} className="flex items-start gap-3">
                    <span className="mt-1 h-2.5 w-2.5 rounded-full shrink-0" style={{ background: cat.color }} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{task.title}</p>
                      <p className="text-xs text-slate-500">
                        {task.due_date} • {task.due_time ? formatTime(task.due_time) : "без времени"} • {cat.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <GoalsMiniPanel goals={goals} highlightId={selectedGoalStep} onHighlight={setSelectedGoalStep} />
      </aside>
    </div>
  );
}

function TaskRow({ task, currentUserId, onToggle, onDelete, onEdit }: { task: Task; currentUserId: string; onToggle: (t: Task) => void; onDelete: (t: Task) => void; onEdit: (t: Task) => void }) {
  const cat = CATEGORIES[task.category];
  const Icon = cat.icon;
  const isOwner = task.user_id === currentUserId;
  const isShared = (task.shared_with_emails ?? []).length > 0 || !isOwner;
  return (
    <div className={`group flex items-center gap-3 rounded-xl border border-borderSoft dark:border-slate-700 bg-white dark:bg-slate-900/60 px-3 py-2.5 transition hover:shadow-sm ${task.is_done ? "opacity-60" : ""}`}>
      <button
        onClick={() => onToggle(task)}
        className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition ${task.is_done ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300 dark:border-slate-600 hover:border-indigo-400"}`}
        aria-label={task.is_done ? "Снять выполнение" : "Выполнить"}
      >
        {task.is_done && <Check size={12} strokeWidth={3} />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={`text-sm font-medium truncate ${task.is_done ? "line-through text-slate-400" : ""}`}>{task.title}</p>
          {task.sync_calendar && <CalendarClock size={13} className="text-slate-400 shrink-0" />}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5" style={{ background: cat.soft, color: cat.color }}>
            <Icon size={11} />{cat.label}
          </span>
          {task.due_time && <span className="inline-flex items-center gap-1"><Clock size={11} />{formatTime(task.due_time)}</span>}
          {task.reminder_minutes >= 0 && <span>🔔 {task.reminder_minutes === 0 ? "в момент" : `за ${task.reminder_minutes} мин`}</span>}
          {isShared && <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Users size={11} />{isOwner ? "Общая" : `От ${task.owner_email || "пользователя"}`}</span>}
        </div>
      </div>

      {isOwner && (
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
          <button className="btn-secondary !px-2 !py-1.5" onClick={() => onEdit(task)} aria-label="Редактировать"><Pencil size={13} /></button>
          <button className="btn-secondary !px-2 !py-1.5 text-rose-500" onClick={() => onDelete(task)} aria-label="Удалить"><Trash2 size={13} /></button>
        </div>
      )}
    </div>
  );
}
