import { ACHIEVEMENTS, XP_PER_LEVEL } from "./constants";
import type { Category, MonthlyGoal, Task, UserGamification } from "./types";

export function levelFromXp(xp: number): number {
  return Math.max(1, Math.floor(xp / XP_PER_LEVEL) + 1);
}

export function xpProgress(xp: number): { current: number; needed: number; percent: number } {
  const current = xp % XP_PER_LEVEL;
  return { current, needed: XP_PER_LEVEL, percent: Math.round((current / XP_PER_LEVEL) * 100) };
}

export function computeDayMaster(tasksForDay: Task[]): boolean {
  return tasksForDay.length > 0 && tasksForDay.every((t) => t.is_done);
}

export function computeBalance(tasksForDay: Task[]): boolean {
  const doneCategories = new Set(tasksForDay.filter((t) => t.is_done).map((t) => t.category));
  return doneCategories.size >= 4;
}

export function hasAchievement(g: UserGamification | null, id: string): boolean {
  return !!g?.unlocked_achievements?.includes(id);
}

export function achievementDefs() {
  return ACHIEVEMENTS;
}

export function monthGoalProgress(goals: MonthlyGoal[]): { percent: number; done: number; total: number } {
  const total = goals.length;
  if (total === 0) return { percent: 0, done: 0, total: 0 };
  const done = goals.filter((g) => g.current_value >= g.target_value).length;
  const ratio = goals.reduce((acc, g) => acc + Math.min(1, g.current_value / Math.max(1, g.target_value)), 0) / total;
  return { percent: Math.round(ratio * 100), done, total };
}

export function categoryLabel(category: Category): string {
  const map: Record<Category, string> = { work: "Работа", home: "Дом", health: "Здоровье", family: "Семья", personal: "Личное" };
  return map[category];
}
