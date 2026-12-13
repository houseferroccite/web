"use client";

import { Award, Flame, Gauge, Wifi, WifiOff } from "lucide-react";
import type { MonthlyGoal, Task, UserGamification } from "@/lib/types";
import { XP_PER_LEVEL } from "@/lib/constants";
import { monthGoalProgress } from "@/lib/gamification";

type Props = {
  gamification: UserGamification | null;
  todayTasks: Task[];
  goals: MonthlyGoal[];
  syncStatus: "offline" | "syncing" | "synced";
};

export function TopStats({ gamification, todayTasks, goals, syncStatus }: Props) {
  const xp = gamification?.xp ?? 0;
  const level = gamification?.level ?? 1;
  const xpInLevel = xp % XP_PER_LEVEL;
  const xpPercent = Math.round((xpInLevel / XP_PER_LEVEL) * 100);
  const done = todayTasks.filter((t) => t.is_done).length;
  const total = todayTasks.length;
  const dayPercent = total === 0 ? 0 : Math.round((done / total) * 100);
  const streak = gamification?.streak_days ?? 0;
  const goalInfo = monthGoalProgress(goals);
  const achievements = gamification?.unlocked_achievements?.length ?? 0;

  return (
    <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <div className="card p-4 flex items-center gap-4">
        <div className="h-12 w-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-accentIndigo flex items-center justify-center">
          <Gauge size={22} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-slate-500 dark:text-slate-400">Уровень {level}</p>
            <span className="text-xs text-slate-400">{xp} XP</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-accentIndigo to-accentTeal transition-all" style={{ width: `${xpPercent}%` }} />
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>{xpInLevel}/{XP_PER_LEVEL} XP</span>
            <span className="inline-flex items-center gap-1"><Flame size={12} className="text-orange-500" />{streak} дн.</span>
          </div>
        </div>
      </div>

      <div className="card p-4 flex items-center gap-4">
        <div className="h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
          <Award size={22} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-slate-500 dark:text-slate-400">Выполнено сегодня</p>
            <span className="text-xs font-medium">{dayPercent}%</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${dayPercent}%` }} />
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>{done}/{total} задач</span>
            <span className="inline-flex items-center gap-1">
              {syncStatus === "synced" ? <Wifi size={12} className="text-emerald-500" /> : <WifiOff size={12} className="text-amber-500" />}
              {syncStatus === "synced" ? "Виджет синхронизирован" : "Синхронизация..."}
            </span>
          </div>
        </div>
      </div>

      <div className="card p-4 flex items-center gap-4">
        <div className="h-12 w-12 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-500 flex items-center justify-center">
          <Award size={22} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-slate-500 dark:text-slate-400">Ачивки месяца</p>
            <span className="text-xs font-medium">{achievements}</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${goalInfo.percent}%` }} />
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>Цели: {goalInfo.done}/{goalInfo.total}</span>
            <span>{goalInfo.percent}% прогресса</span>
          </div>
        </div>
      </div>
    </section>
  );
}
