export type Category = "work" | "home" | "health" | "family" | "personal";

export type Task = {
  id: string;
  user_id: string;
  owner_email: string;
  shared_with_emails: string[];
  title: string;
  notes: string;
  due_date: string; // YYYY-MM-DD
  due_time: string | null; // HH:mm:ss
  category: Category;
  is_done: boolean;
  reminder_minutes: number; // -1 none, 0/15/30/60
  sync_calendar: boolean;
  calendar_event_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type MonthlyGoal = {
  id: string;
  user_id: string;
  month_key: string; // YYYY-MM
  title: string;
  category: Category;
  current_value: number;
  target_value: number;
  unit: string;
  created_at: string;
  updated_at: string;
};

export type UserGamification = {
  user_id: string;
  xp: number;
  level: number;
  streak_days: number;
  last_active_date: string | null;
  unlocked_achievements: string[];
  updated_at: string;
};

export type PlannerView = "day" | "week" | "month";

export type AchievementDef = {
  id: string;
  title: string;
  description: string;
  icon: string;
};

export type CalendarEvent = {
  id: string;
  title: string;
  start: string; // ISO
  end: string;   // ISO
  source: "google";
};
