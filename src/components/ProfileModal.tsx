"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Flame, ListChecks, LogOut, RefreshCw, Target, Trophy, Users, X } from "lucide-react";
import type { MonthlyGoal, Task, UserGamification } from "@/lib/types";

type Props = {
  open: boolean;
  email: string;
  userId: string;
  gamification: UserGamification | null;
  tasks: Task[];
  goals: MonthlyGoal[];
  syncStatus: "offline" | "syncing" | "synced";
  onClose: () => void;
  onSync: () => void;
  onSignOut: () => void;
};

export function ProfileModal({ open, email, userId, gamification, tasks, goals, syncStatus, onClose, onSync, onSignOut }: Props) {
  const [copied, setCopied] = useState(false);
  const stats = useMemo(() => {
    const done = tasks.filter((t) => t.is_done).length;
    const shared = tasks.filter((t) => t.user_id !== userId || (t.shared_with_emails ?? []).length > 0).length;
    const goalsDone = goals.filter((g) => g.current_value >= g.target_value).length;
    return { total: tasks.length, done, shared, goals: goals.length, goalsDone };
  }, [tasks, goals, userId]);

  if (!open) return null;

  const name = email ? email.split("@")[0] : "Профиль";
  const initials = name.slice(0, 2).toUpperCase();

  async function copyId() {
    try {
      await navigator.clipboard.writeText(userId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-borderSoft dark:border-slate-700 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-borderSoft dark:border-slate-700">
          <h2 className="font-semibold text-lg">Профиль</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600" aria-label="Закрыть"><X size={20} /></button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-accentIndigo to-accentTeal text-white flex items-center justify-center text-lg font-semibold shadow-card">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="font-semibold truncate">{name}</p>
              <p className="text-sm text-slate-500 truncate">{email}</p>
              <p className="text-xs text-emerald-600 mt-1">
                {syncStatus === "synced" ? "Синхронизировано" : syncStatus === "syncing" ? "Синхронизация…" : "Офлайн"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-borderSoft dark:border-slate-700 p-3">
              <div className="flex items-center gap-1 text-xs text-slate-500"><Trophy size={13} />Уровень</div>
              <p className="text-xl font-semibold mt-1">{gamification?.level ?? 1}</p>
            </div>
            <div className="rounded-xl border border-borderSoft dark:border-slate-700 p-3">
              <div className="flex items-center gap-1 text-xs text-slate-500"><Flame size={13} />Стрик</div>
              <p className="text-xl font-semibold mt-1">{gamification?.streak_days ?? 0}</p>
            </div>
            <div className="rounded-xl border border-borderSoft dark:border-slate-700 p-3">
              <div className="flex items-center gap-1 text-xs text-slate-500"><Target size={13} />XP</div>
              <p className="text-xl font-semibold mt-1">{gamification?.xp ?? 0}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-borderSoft dark:border-slate-700 p-3 flex items-center gap-3">
              <ListChecks size={18} className="text-accentIndigo" />
              <div>
                <p className="text-sm font-medium">{stats.done} / {stats.total}</p>
                <p className="text-xs text-slate-500">задач выполнено</p>
              </div>
            </div>
            <div className="rounded-xl border border-borderSoft dark:border-slate-700 p-3 flex items-center gap-3">
              <Users size={18} className="text-accentTeal" />
              <div>
                <p className="text-sm font-medium">{stats.shared}</p>
                <p className="text-xs text-slate-500">совместных задач</p>
              </div>
            </div>
            <div className="rounded-xl border border-borderSoft dark:border-slate-700 p-3 flex items-center gap-3 col-span-2">
              <Target size={18} className="text-amber-500" />
              <div>
                <p className="text-sm font-medium">{stats.goalsDone} / {stats.goals}</p>
                <p className="text-xs text-slate-500">целей месяца закрыто</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-borderSoft dark:border-slate-700 p-3">
            <p className="text-xs text-slate-500 mb-1">ID аккаунта</p>
            <div className="flex items-center gap-2">
              <code className="text-xs truncate flex-1">{userId}</code>
              <button type="button" onClick={() => void copyId()} className="btn-secondary !px-2 !py-1.5" aria-label="Скопировать ID">
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={onSync}>
              <RefreshCw size={15} className={syncStatus === "syncing" ? "animate-spin" : ""} />Синхронизировать
            </button>
            <button type="button" className="btn-secondary text-rose-600" onClick={onSignOut}>
              <LogOut size={15} />Выйти
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
