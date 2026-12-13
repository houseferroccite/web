"use client";

import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CalendarDays, Loader2, Mail } from "lucide-react";

function formatAuthError(message: string) {
  if (message.includes("provider is not enabled")) {
    return "Google-вход не включён в Supabase. Включите провайдер Google в Authentication → Providers и добавьте Client ID/Secret.";
  }
  return message;
}

export function AuthPanel({ supabase }: { supabase: SupabaseClient }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setMessage(null);

    if (mode === "signup") {
      const { error: err } = await supabase.auth.signUp({ email, password });
      if (err) setError(formatAuthError(err.message));
      else setMessage("Аккаунт создан. Проверьте почту для подтверждения, если требуется.");
    } else {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) setError(formatAuthError(err.message));
    }
    setBusy(false);
  }

  async function google() {
    setError(null);
    const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined;
    const { error: err } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    if (err) setError(formatAuthError(err.message));
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-accentIndigo to-accentTeal text-white flex items-center justify-center shadow-card mb-3">
            <CalendarDays size={26} />
          </div>
          <h1 className="text-2xl font-semibold">PulsePlan</h1>
          <p className="text-sm text-slate-500 mt-1">Умный планер с синхронизацией и геймификацией</p>
        </div>

        <div className="card p-5">
          <div className="inline-flex w-full rounded-xl border border-borderSoft dark:border-slate-700 p-1 mb-4 bg-slate-50 dark:bg-slate-900">
            {(["signin", "signup"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={`flex-1 rounded-lg py-2 text-sm transition ${mode === m ? "bg-white dark:bg-slate-800 shadow-sm font-medium" : "text-slate-500"}`}>
                {m === "signin" ? "Вход" : "Регистрация"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm font-medium">
              Email
              <input type="email" className="input mt-1" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email" />
            </label>
            <label className="block text-sm font-medium">
              Пароль
              <input type="password" className="input mt-1" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Минимум 6 символов" minLength={6} required autoComplete={mode === "signin" ? "current-password" : "new-password"} />
            </label>

            {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
            {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>}

            <button type="submit" className="btn-primary w-full justify-center" disabled={busy}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
              {mode === "signin" ? "Войти" : "Создать аккаунт"}
            </button>
          </form>

          <div className="flex items-center gap-3 my-4">
            <div className="h-px bg-borderSoft dark:bg-slate-700 flex-1" />
            <span className="text-xs text-slate-400">или</span>
            <div className="h-px bg-borderSoft dark:bg-slate-700 flex-1" />
          </div>

          <button type="button" className="btn-secondary w-full justify-center" onClick={google}>
            Продолжить с Google
          </button>
        </div>

        <p className="text-center text-xs text-slate-400 mt-4">
          Вход синхронизируется с Supabase Realtime
        </p>
      </div>
    </div>
  );
}
