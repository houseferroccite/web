"use client";

import { Award, Lock, Trophy } from "lucide-react";
import type { UserGamification } from "@/lib/types";
import { ACHIEVEMENTS, XP_PER_LEVEL } from "@/lib/constants";

export function AchievementsView({ gamification }: { gamification: UserGamification | null }) {
  const unlocked = new Set(gamification?.unlocked_achievements ?? []);
  const xp = gamification?.xp ?? 0;
  const level = gamification?.level ?? 1;

  return (
    <div className="space-y-4">
      <div className="card p-5 flex items-center gap-4">
        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-accentIndigo to-accentTeal text-white flex items-center justify-center">
          <Trophy size={26} />
        </div>
        <div className="flex-1">
          <p className="text-sm text-slate-500">Уровень {level}</p>
          <p className="text-2xl font-semibold">{xp} XP</p>
          <div className="mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-accentIndigo to-accentTeal" style={{ width: `${Math.round(((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100)}%` }} />
          </div>
        </div>
        <div className="text-right text-sm">
          <p className="text-slate-500">Стрик</p>
          <p className="text-xl font-semibold text-orange-500">{gamification?.streak_days ?? 0} дн.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {ACHIEVEMENTS.map((a) => {
          const isUnlocked = unlocked.has(a.id);
          return (
            <div key={a.id} className={`card p-4 ${isUnlocked ? "ring-1 ring-amber-300" : "opacity-85"}`}>
              <div className="flex items-start gap-3">
                <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${isUnlocked ? "bg-amber-100 text-amber-600 dark:bg-amber-500/10" : "bg-slate-100 text-slate-400 dark:bg-slate-800"}`}>
                  {isUnlocked ? <Award size={20} /> : <Lock size={18} />}
                </div>
                <div>
                  <p className="font-medium">{a.title}</p>
                  <p className="text-sm text-slate-500 mt-0.5">{a.description}</p>
                  <p className="text-xs mt-2 text-slate-400">{isUnlocked ? "Разблокировано" : "Не разблокировано"}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
