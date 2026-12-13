"use client";

import { useState } from "react";
import { Plus, Target, Trash2, TrendingUp } from "lucide-react";
import type { Category, MonthlyGoal } from "@/lib/types";
import { CATEGORIES } from "@/lib/constants";

type Props = {
  monthLabel: string;
  goals: MonthlyGoal[];
  progressPercent: number;
  onCreate: (payload: { title: string; category: Category; target_value: number; unit: string }) => Promise<void>;
  onIncrement: (goal: MonthlyGoal) => Promise<void>;
  onDelete: (goal: MonthlyGoal) => Promise<void>;
};

export function GoalsView({ monthLabel, goals, progressPercent, onCreate, onIncrement, onDelete }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("health");
  const [target, setTarget] = useState(12);
  const [unit, setUnit] = useState("раз");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    await onCreate({ title: title.trim(), category, target_value: target, unit });
    setTitle("");
    setTarget(12);
    setUnit("раз");
    setShowForm(false);
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <div className="card p-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400 capitalize">{monthLabel}</p>
          <h3 className="text-xl font-semibold">Цели месяца</h3>
          <p className="text-sm text-slate-500 mt-1">Средний прогресс: {progressPercent}%</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}><Plus size={16} />Новая цель</button>
      </div>

      {showForm && (
        <form className="card p-4 space-y-3" onSubmit={submit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="text-sm">
              Название
              <input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="12 тренировок" required />
            </label>
            <label className="text-sm">
              Сфера
              <select className="input mt-1" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                {Object.entries(CATEGORIES).map(([value, meta]) => <option key={value} value={value}>{meta.label}</option>)}
              </select>
            </label>
            <label className="text-sm">
              Цель (число)
              <input type="number" min={1} max={1000} className="input mt-1" value={target} onChange={(e) => setTarget(Number(e.target.value))} required />
            </label>
            <label className="text-sm">
              Единица
              <input className="input mt-1" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="раз / книга / км" required />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Отмена</button>
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Сохранение…" : "Создать цель"}</button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-accentIndigo flex items-center justify-center mb-3">
            <Target size={22} />
          </div>
          <p className="font-medium">Пока нет целей</p>
          <p className="text-sm text-slate-500 mt-1">Например: «12 тренировок — Здоровье» или «4 семейных выезда — Семья».</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {goals.map((goal) => {
            const cat = CATEGORIES[goal.category];
            const Icon = cat.icon;
            const percent = Math.min(100, Math.round((goal.current_value / Math.max(1, goal.target_value)) * 100));
            const completed = goal.current_value >= goal.target_value;
            return (
              <div key={goal.id} className={`card p-4 ${completed ? "ring-1 ring-emerald-300" : ""}`}>
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ background: cat.soft, color: cat.color }}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium truncate">{goal.title}</p>
                      <button className="text-slate-400 hover:text-rose-500" onClick={() => void onDelete(goal)} aria-label="Удалить цель">
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{cat.label} • {goal.current_value} / {goal.target_value} {goal.unit}</p>
                  </div>
                </div>

                <div className="mt-3 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, background: cat.color }} />
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-slate-400 inline-flex items-center gap-1"><TrendingUp size={12} />{percent}%</span>
                  <button
                    className="btn-primary !py-2 !px-3 !text-xs"
                    onClick={() => void onIncrement(goal)}
                    disabled={completed}
                  >
                    <Plus size={14} />+1 шаг
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
