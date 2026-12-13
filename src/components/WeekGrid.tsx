"use client";

import type { Task } from "@/lib/types";
import { CATEGORIES } from "@/lib/constants";
import { formatShortDate, isToday, toDateKey } from "@/lib/date";
import { Check } from "lucide-react";

type Props = {
  days: Date[];
  tasks: Task[];
  onSelectDay: (d: Date) => void;
  onToggle: (t: Task) => void;
};

export function WeekGrid({ days, tasks, onSelectDay, onToggle }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
      {days.map((day) => {
        const key = toDateKey(day);
        const dayTasks = tasks.filter((t) => t.due_date === key).sort((a, b) => (a.due_time ?? "99:99").localeCompare(b.due_time ?? "99:99"));
        const done = dayTasks.filter((t) => t.is_done).length;
        const today = isToday(day);
        return (
          <div key={key} className={`card p-3 flex flex-col min-h-[220px] ${today ? "ring-2 ring-indigo-300/60" : ""}`}>
            <button className="text-left mb-2" onClick={() => onSelectDay(day)}>
              <p className={`text-xs uppercase tracking-wide ${today ? "text-accentIndigo font-semibold" : "text-slate-400"}`}>
                {day.toLocaleDateString("ru-RU", { weekday: "short" })}
              </p>
              <div className="flex items-center justify-between">
                <p className="text-lg font-semibold">{formatShortDate(day)}</p>
                {dayTasks.length > 0 && (
                  <span className={`text-[11px] px-2 py-0.5 rounded-full ${done === dayTasks.length ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10" : "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10"}`}>
                    {done}/{dayTasks.length}
                  </span>
                )}
              </div>
            </button>

            <div className="space-y-2 flex-1">
              {dayTasks.length === 0 && <p className="text-xs text-slate-400 py-4">Нет задач</p>}
              {dayTasks.slice(0, 5).map((task) => {
                const cat = CATEGORIES[task.category];
                return (
                  <div key={task.id} className="flex items-start gap-2 rounded-lg p-2" style={{ background: cat.soft }}>
                    <button
                      className={`mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0 ${task.is_done ? "bg-emerald-500 border-emerald-500 text-white" : "border-white/70 bg-white/50"}`}
                      onClick={() => onToggle(task)}
                      aria-label="Toggle"
                    >
                      {task.is_done && <Check size={10} strokeWidth={3} />}
                    </button>
                    <div className="min-w-0">
                      <p className={`text-xs font-medium truncate ${task.is_done ? "line-through opacity-60" : ""}`} style={{ color: cat.color }}>{task.title}</p>
                      <p className="text-[10px] opacity-70" style={{ color: cat.color }}>{task.due_time ? task.due_time.slice(0, 5) : "весь день"}</p>
                    </div>
                  </div>
                );
              })}
              {dayTasks.length > 5 && <p className="text-[11px] text-slate-400">+ ещё {dayTasks.length - 5}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
