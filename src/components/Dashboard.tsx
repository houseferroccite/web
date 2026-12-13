"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import { addDays, addMonths } from "date-fns";
import { createClient } from "@/lib/supabaseClient";
import type { Category, MonthlyGoal, PlannerView, Task, UserGamification } from "@/lib/types";
import { CATEGORY_OPTIONS, XP_PER_GOAL_STEP, XP_PER_TASK } from "@/lib/constants";
import { formatHumanDate, getMonthGrid, getWeekDays, toDateKey, toMonthKey } from "@/lib/date";
import { computeBalance, computeDayMaster, hasAchievement, monthGoalProgress } from "@/lib/gamification";
import { TopStats } from "./TopStats";
import { DayTimeline } from "./DayTimeline";
import { WeekGrid } from "./WeekGrid";
import { MonthCalendar } from "./MonthCalendar";
import { GoalsView } from "./GoalsView";
import { AchievementsView } from "./AchievementsView";
import { TaskModal } from "./TaskModal";
import { AuthPanel } from "./AuthPanel";
import { ProfileModal } from "./ProfileModal";
import { CalendarDays, ChevronLeft, ChevronRight, LogOut, Plus, RefreshCw, Settings2 } from "lucide-react";

type Tab = PlannerView | "goals" | "achievements";

const emptyGamification = (userId: string): UserGamification => ({
  user_id: userId,
  xp: 0,
  level: 1,
  streak_days: 0,
  last_active_date: null,
  unlocked_achievements: [],
  updated_at: new Date().toISOString(),
});

export function Dashboard() {
  const supabase = useMemo(() => createClient(), []);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<"offline" | "syncing" | "synced">("syncing");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<MonthlyGoal[]>([]);
  const [gamification, setGamification] = useState<UserGamification | null>(null);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [tab, setTab] = useState<Tab>("day");
  const [categoryFilter, setCategoryFilter] = useState<Category | "all">("all");
  const [showCalendarEvents, setShowCalendarEvents] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedDateKey = toDateKey(selectedDate);
  const monthKey = toMonthKey(selectedDate);

  const refreshAll = useCallback(async (userId: string) => {
    setSyncStatus("syncing");
    const [tasksRes, goalsRes, gamRes] = await Promise.all([
      supabase.from("tasks").select("*").order("due_date", { ascending: true }).order("due_time", { ascending: true, nullsFirst: false }),
      supabase.from("monthly_goals").select("*").eq("user_id", userId).eq("month_key", monthKey).order("created_at", { ascending: true }),
      supabase.from("user_gamification").select("*").eq("user_id", userId).maybeSingle(),
    ]);

    if (tasksRes.error) setError(tasksRes.error.message);
    if (goalsRes.error) setError(goalsRes.error.message);
    if (gamRes.error) setError(gamRes.error.message);

    if (tasksRes.data) setTasks(tasksRes.data as Task[]);
    if (goalsRes.data) setGoals(goalsRes.data as MonthlyGoal[]);
    if (gamRes.data) setGamification(gamRes.data as UserGamification);
    else setGamification((prev) => prev ?? emptyGamification(userId));

    setSyncStatus("synced");
  }, [supabase, monthKey]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      const uid = data.session?.user.id ?? null;
      setSessionUserId(uid);
      setUserEmail(data.session?.user.email ?? "");
      setLoading(false);
      if (uid) await refreshAll(uid);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const uid = session?.user.id ?? null;
      setSessionUserId(uid);
      setUserEmail(session?.user.email ?? "");
      if (uid) await refreshAll(uid);
      else {
        setTasks([]);
        setGoals([]);
        setGamification(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase, refreshAll]);

  useEffect(() => {
    if (sessionUserId) void refreshAll(sessionUserId);
  }, [sessionUserId, monthKey, refreshAll]);

  useEffect(() => {
    if (!sessionUserId) return;
    const channel = supabase
      .channel(`pulseplan-${sessionUserId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => {
        void refreshAll(sessionUserId);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "monthly_goals", filter: `user_id=eq.${sessionUserId}` }, () => {
        void refreshAll(sessionUserId);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "user_gamification", filter: `user_id=eq.${sessionUserId}` }, () => {
        void refreshAll(sessionUserId);
      })
      .subscribe((status) => {
        setSyncStatus(status === "SUBSCRIBED" ? "synced" : "syncing");
      });

    return () => { void supabase.removeChannel(channel); };
  }, [sessionUserId, supabase, refreshAll]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => (categoryFilter === "all" ? true : t.category === categoryFilter));
  }, [tasks, categoryFilter]);

  const dayTasks = useMemo(() => filteredTasks.filter((t) => t.due_date === selectedDateKey), [filteredTasks, selectedDateKey]);
  const todayKey = toDateKey(new Date());
  const todayTasks = useMemo(() => tasks.filter((t) => t.due_date === todayKey), [tasks, todayKey]);
  const monthGoals = goals;
  const goalProgress = useMemo(() => monthGoalProgress(monthGoals), [monthGoals]);

  async function award(event: "task_completed" | "goal_step" | "undo_task" | "unlock_achievement", xp: number, achievement?: string) {
    if (!sessionUserId) return;
    const { data, error: rpcError } = await supabase.rpc("apply_gamification_event", {
      p_event: event,
      p_xp: xp,
      p_day: toDateKey(new Date()),
      p_achievement: achievement ?? null,
    });
    if (!rpcError && data) setGamification(data as UserGamification);
  }

  async function unlockIfNeeded(id: string, condition: boolean) {
    if (!condition || !gamification || hasAchievement(gamification, id)) return;
    await award("unlock_achievement", 0, id);
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.75 } });
  }

  async function handleSaveTask(payload: Partial<Task> & { title: string; due_date: string; category: Category }) {
    if (!sessionUserId) return;
    setSyncStatus("syncing");

    if (editingTask) {
      const { error: upErr } = await supabase.from("tasks").update({
        title: payload.title,
        notes: payload.notes ?? "",
        due_date: payload.due_date,
        due_time: payload.due_time ?? null,
        category: payload.category,
        reminder_minutes: payload.reminder_minutes ?? -1,
        sync_calendar: payload.sync_calendar ?? false,
      }).eq("id", editingTask.id).eq("user_id", sessionUserId);
      if (upErr) setError(upErr.message);
      if ((payload.sync_calendar ?? false) && !hasAchievement(gamification, "sync")) {
        await unlockIfNeeded("sync", true);
      }
    } else {
      const { data, error: insErr } = await supabase.from("tasks").insert({
        user_id: sessionUserId,
        title: payload.title,
        notes: payload.notes ?? "",
        due_date: payload.due_date,
        due_time: payload.due_time ?? null,
        category: payload.category,
        is_done: false,
        reminder_minutes: payload.reminder_minutes ?? -1,
        sync_calendar: payload.sync_calendar ?? false,
      }).select("*").single();
      if (insErr) setError(insErr.message);
      if (data && payload.sync_calendar && !hasAchievement(gamification, "sync")) {
        await unlockIfNeeded("sync", true);
      }
    }

    setModalOpen(false);
    setEditingTask(null);
    await refreshAll(sessionUserId);
  }

  async function toggleTask(task: Task) {
    if (!sessionUserId) return;
    const nextDone = !task.is_done;
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, is_done: nextDone, completed_at: nextDone ? new Date().toISOString() : null } : t));
    setSyncStatus("syncing");

    const { error: upErr } = await supabase.from("tasks").update({
      is_done: nextDone,
      completed_at: nextDone ? new Date().toISOString() : null,
    }).eq("id", task.id);
    if (upErr) { setError(upErr.message); await refreshAll(sessionUserId); return; }

    if (nextDone) {
      await award("task_completed", XP_PER_TASK);
      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
        // no-op: permission requested via settings button
      }
      const updatedDayTasks = tasks.map((t) => t.id === task.id ? { ...t, is_done: true } : t).filter((t) => t.due_date === task.due_date);
      const completedCount = tasks.filter((t) => t.is_done || t.id === task.id).length;
      await unlockIfNeeded("first_step", completedCount >= 1 || nextDone);
      await unlockIfNeeded("day_master", computeDayMaster(updatedDayTasks));
      await unlockIfNeeded("balance", computeBalance(updatedDayTasks));
      confetti({ particleCount: 45, spread: 55, origin: { y: 0.8 }, colors: ["#4F46E5", "#14B8A6", "#F59E0B"] });
    } else {
      await award("undo_task", XP_PER_TASK);
    }

    await refreshAll(sessionUserId);
  }

  async function deleteTask(task: Task) {
    if (!sessionUserId) return;
    setSyncStatus("syncing");
    const { error: delErr } = await supabase.from("tasks").delete().eq("id", task.id).eq("user_id", sessionUserId);
    if (delErr) setError(delErr.message);
    await refreshAll(sessionUserId);
  }

  async function shareTask(taskId: string, email: string) {
    if (!sessionUserId) return { error: "Нет активной сессии" };
    const { data, error: rpcError } = await supabase.rpc("share_task_by_email", {
      p_task_id: taskId,
      p_email: email,
    });
    if (rpcError) {
      const message = rpcError.message.includes("Could not find the function")
        ? "Совместный доступ не настроен в базе. Выполните supabase/sharing.sql."
        : rpcError.message;
      return { error: message };
    }
    await refreshAll(sessionUserId);
    return { emails: (data as string[]) ?? [] };
  }

  async function unshareTask(taskId: string, email: string) {
    if (!sessionUserId) return { error: "Нет активной сессии" };
    const { data, error: rpcError } = await supabase.rpc("unshare_task_by_email", {
      p_task_id: taskId,
      p_email: email,
    });
    if (rpcError) return { error: rpcError.message };
    await refreshAll(sessionUserId);
    return { emails: (data as string[]) ?? [] };
  }

  async function createGoal(payload: { title: string; category: Category; target_value: number; unit: string }) {
    if (!sessionUserId) return;
    setSyncStatus("syncing");
    const { error: insErr } = await supabase.from("monthly_goals").insert({
      user_id: sessionUserId,
      month_key: monthKey,
      title: payload.title,
      category: payload.category,
      target_value: payload.target_value,
      current_value: 0,
      unit: payload.unit,
    });
    if (insErr) setError(insErr.message);
    await refreshAll(sessionUserId);
  }

  async function incrementGoal(goal: MonthlyGoal) {
    if (!sessionUserId || goal.current_value >= goal.target_value) return;
    setSyncStatus("syncing");
    const next = Math.min(goal.target_value, goal.current_value + 1);
    const { error: upErr } = await supabase.from("monthly_goals").update({ current_value: next }).eq("id", goal.id).eq("user_id", sessionUserId);
    if (upErr) { setError(upErr.message); return; }
    await award("goal_step", XP_PER_GOAL_STEP);
    await unlockIfNeeded("goal_progress", true);
    await unlockIfNeeded("month_conqueror", next >= goal.target_value);
    if (next >= goal.target_value) confetti({ particleCount: 120, spread: 80, origin: { y: 0.7 } });
    await refreshAll(sessionUserId);
  }

  async function deleteGoal(goal: MonthlyGoal) {
    if (!sessionUserId) return;
    setSyncStatus("syncing");
    const { error: delErr } = await supabase.from("monthly_goals").delete().eq("id", goal.id).eq("user_id", sessionUserId);
    if (delErr) setError(delErr.message);
    await refreshAll(sessionUserId);
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  async function requestNotifications() {
    if (!("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    if (perm === "granted") new Notification("PulsePlan", { body: "Уведомления включены" });
  }

  function navigateDate(direction: -1 | 1) {
    if (tab === "month") setSelectedDate((d) => addMonths(d, direction));
    else if (tab === "week") setSelectedDate((d) => addDays(d, direction * 7));
    else setSelectedDate((d) => addDays(d, direction));
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Загрузка…</div>;
  }

  if (!sessionUserId) {
    return <AuthPanel supabase={supabase} />;
  }

  const headerDateLabel = tab === "month"
    ? selectedDate.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })
    : tab === "week"
      ? (() => { const days = getWeekDays(selectedDate); return `${days[0].toLocaleDateString("ru-RU", { day: "numeric", month: "short" })} – ${days[6].toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}`; })()
      : formatHumanDate(selectedDate);

  return (
    <main className="min-h-screen px-4 py-5 md:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-accentIndigo to-accentTeal flex items-center justify-center text-white shadow-card">
              <CalendarDays size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">PulsePlan</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Умный планер с синхронизацией</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button className="btn-secondary" onClick={() => setSelectedDate(new Date())}>Сегодня</button>
            <button className="btn-secondary" onClick={requestNotifications}><Settings2 size={16} />Уведомления</button>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="h-10 w-10 rounded-full bg-gradient-to-br from-accentIndigo to-accentTeal text-white text-sm font-semibold shadow-card"
              title="Профиль"
            >
              {userEmail ? userEmail.split("@")[0].slice(0, 2).toUpperCase() : "PP"}
            </button>
            <button className="btn-secondary" onClick={() => void signOut()}><LogOut size={16} />Выйти</button>
            <button className="btn-primary" onClick={() => { setEditingTask(null); setModalOpen(true); }}><Plus size={16} />Новая задача</button>
          </div>
        </header>

        <TopStats gamification={gamification} todayTasks={todayTasks} goals={monthGoals} syncStatus={syncStatus} />

        <div className="card p-3 md:p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-borderSoft dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-1">
              {([
                ["day", "День"],
                ["week", "Неделя"],
                ["month", "Месяц"],
                ["goals", "Цели"],
                ["achievements", "Ачивки"],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setTab(value)}
                  className={`px-3 py-2 text-sm rounded-lg transition ${tab === value ? "bg-white dark:bg-slate-800 shadow-sm font-medium" : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select className="input !w-auto" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as Category | "all")}>
              {CATEGORY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <label className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 px-2">
              <input type="checkbox" className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" checked={showCalendarEvents} onChange={(e) => setShowCalendarEvents(e.target.checked)} />
              События календаря
            </label>
          </div>
        </div>

        {(tab === "day" || tab === "week" || tab === "month") && (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button className="btn-secondary !px-3" onClick={() => navigateDate(-1)}><ChevronLeft size={16} /></button>
              <button className="btn-secondary !px-3" onClick={() => navigateDate(1)}><ChevronRight size={16} /></button>
              <h2 className="text-lg font-semibold capitalize ml-1">{headerDateLabel}</h2>
            </div>
            <div className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <RefreshCw size={14} className={syncStatus === "syncing" ? "animate-spin" : ""} />
              {syncStatus === "synced" ? "Синхронизировано" : syncStatus === "syncing" ? "Синхронизация..." : "Офлайн"}
            </div>
          </div>
        )}

        {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

        {tab === "day" && (
          <DayTimeline
            date={selectedDate}
            currentUserId={sessionUserId}
            tasks={dayTasks}
            goals={monthGoals}
            showCalendarEvents={showCalendarEvents}
            onToggle={toggleTask}
            onDelete={deleteTask}
            onEdit={(t) => { setEditingTask(t); setModalOpen(true); }}
            onAdd={() => { setEditingTask(null); setModalOpen(true); }}
          />
        )}

        {tab === "week" && (
          <WeekGrid
            days={getWeekDays(selectedDate)}
            tasks={filteredTasks}
            onSelectDay={(d) => { setSelectedDate(d); setTab("day"); }}
            onToggle={toggleTask}
          />
        )}

        {tab === "month" && (
          <MonthCalendar
            anchor={selectedDate}
            days={getMonthGrid(selectedDate)}
            tasks={filteredTasks}
            onSelectDay={(d) => { setSelectedDate(d); setTab("day"); }}
          />
        )}

        {tab === "goals" && (
          <GoalsView
            monthLabel={selectedDate.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })}
            goals={monthGoals}
            progressPercent={goalProgress.percent}
            onCreate={createGoal}
            onIncrement={incrementGoal}
            onDelete={deleteGoal}
          />
        )}

        {tab === "achievements" && <AchievementsView gamification={gamification} />}

      </div>

      <TaskModal
        open={modalOpen}
        task={editingTask}
        defaultDate={selectedDateKey}
        currentUserId={sessionUserId}
        onClose={() => { setModalOpen(false); setEditingTask(null); }}
        onSave={handleSaveTask}
        onShare={shareTask}
        onUnshare={unshareTask}
      />

      <ProfileModal
        open={profileOpen}
        email={userEmail}
        userId={sessionUserId}
        gamification={gamification}
        tasks={tasks}
        goals={monthGoals}
        syncStatus={syncStatus}
        onClose={() => setProfileOpen(false)}
        onSync={() => { void refreshAll(sessionUserId); }}
        onSignOut={() => void signOut()}
      />
    </main>
  );
}
