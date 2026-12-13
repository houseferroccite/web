"use client";

import type { Task } from "@/lib/types";
import { CATEGORIES } from "@/lib/constants";
import { isToday, sameMonth, toDateKey } from "@/lib/date";

type Props = {
  anchor: Date;
  days: Date[];
  tasks: Task[];
  onSelectDay: (d: Date) => void;
};

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function MonthCalendar({ anchor, days, tasks, onSelectDay }: Props) {
  return (
    <div className="card p-4">
      <div className="grid grid-cols-7 gap-2 mb-2">
        {WEEKDAYS.map((d) => (
          <div key={d} className="text-center text-xs font-medium text-slate-400 py-1">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const key = toDateKey(day);
          const dayTasks = tasks.filter((t) => t.due_date === key);
          const inMonth = sameMonth(day, anchor);
          const today = isToday(day);
          const categories = Array.from(new Set(dayTasks.map((t) => t.category))).slice(0, 4);
          return (
            <button
              key={key}
              onClick={() => onSelectDay(day)}
              className={`min-h-[84px] rounded-xl border p-2 text-left transition hover:shadow-sm ${inMonth ? "border-borderSoft dark:border-slate-700 bg-white dark:bg-slate-900/50" : "border-transparent bg-slate-50/60 dark:bg-slate-900/20 opacity-50"} ${today ? "ring-2 ring-indigo-300/60" : ""}`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-sm ${today ? "h-6 w-6 rounded-full bg-accentIndigo text-white flex items-center justify-center font-semibold" : "text-slate-700 dark:text-slate-200"}`}>
                  {day.getDate()}
                </span>
                {dayTasks.length > 0 && <span className="text-[10px] text-slate-400">{dayTasks.length}</span>}
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {categories.map((c) => (
                  <span key={c} className="h-1.5 w-1.5 rounded-full" style={{ background: CATEGORIES[c].color }} />
                ))}
              </div>
              {dayTasks.length > 0 && (
                <p className="mt-1 text-[10px] text-slate-400 truncate">{dayTasks[0].title}</p>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
