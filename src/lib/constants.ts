import type { AchievementDef, Category } from "./types";
import { Briefcase, Home, HeartPulse, Users, Star, type LucideIcon } from "lucide-react";

export const CATEGORIES: Record<Category, { label: string; color: string; soft: string; icon: LucideIcon }> = {
  work: { label: "Работа", color: "#4F46E5", soft: "#EEF2FF", icon: Briefcase },
  home: { label: "Дом", color: "#F59E0B", soft: "#FFFBEB", icon: Home },
  health: { label: "Здоровье", color: "#10B981", soft: "#ECFDF5", icon: HeartPulse },
  family: { label: "Семья", color: "#EC4899", soft: "#FDF2F8", icon: Users },
  personal: { label: "Личное", color: "#8B5CF6", soft: "#F5F3FF", icon: Star },
};

export const CATEGORY_OPTIONS: { value: Category | "all"; label: string }[] = [
  { value: "all", label: "Все сферы" },
  { value: "work", label: "Работа" },
  { value: "home", label: "Дом" },
  { value: "health", label: "Здоровье" },
  { value: "family", label: "Семья" },
  { value: "personal", label: "Личное" },
];

export const REMINDER_OPTIONS = [
  { value: -1, label: "Без напоминания" },
  { value: 0, label: "В момент" },
  { value: 15, label: "За 15 мин" },
  { value: 30, label: "За 30 мин" },
  { value: 60, label: "За 60 мин" },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first_step", title: "Первый шаг", description: "Выполните первую задачу", icon: "footprints" },
  { id: "day_master", title: "Мастер дня", description: "Закройте все задачи за день", icon: "check-circle" },
  { id: "goal_progress", title: "Движение к цели", description: "Сделайте шаг по месячной цели", icon: "target" },
  { id: "month_conqueror", title: "Покоритель месяца", description: "Завершите месячную цель", icon: "crown" },
  { id: "balance", title: "Баланс сфер", description: "Закройте задачи в 4+ категориях за день", icon: "scale" },
  { id: "sync", title: "Синхронизация", description: "Синхронизируйте задачу с календарём", icon: "refresh-cw" },
];

export const XP_PER_TASK = 25;
export const XP_PER_GOAL_STEP = 30;
export const XP_PER_LEVEL = 150;
