"use client";

import type { MonthlyGoal } from "@/lib/types";
import { CATEGORIES } from "@/lib/constants";

export function GoalsMiniPanel({ goals, highlightId, onHighlight }: { goals: MonthlyGoal[]; highlightId: string | null; onHighlight: (id: string) => void }) {
  return (
    <div className="card p-4">
      <h3 className="font-semibold mb-3">Цели месяца</h3>
      {goals.length === 0 ? (
        <p className="text-sm text-slate-500">Целей пока нет. Добавьте на вкладке «Цели».</p>
      ) : (
        <div className="space-y-4">
          {goals.slice(0, 5).map((goal) => {
            const cat = CATEGORIES[goal.category];
            const percent = Math.min(100, Math.round((goal.current_value / Math.max(1, goal.target_value)) * 100));
            return (
              <button key={goal.id} onClick={() => onHighlight(goal.id)} className={`w-full text-left ${highlightId === goal.id ? "ring-2 ring-indigo-200 rounded-lg -m-1 p-1" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium truncate">{goal.title}</p>
                  <span className="text-xs text-slate-400 shrink-0">{goal.current_value}/{goal.target_value}</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, background: cat.color }} />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
