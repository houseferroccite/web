"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabaseClient";

export default function AuthCallbackPage() {
  useEffect(() => {
    const supabase = createClient();
    const code = new URLSearchParams(window.location.search).get("code");
    const run = async () => {
      if (code) {
        await supabase.auth.exchangeCodeForSession(code);
      }
      window.location.replace("/");
    };
    void run();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center text-slate-500">
      Завершаем вход…
    </div>
  );
}
