# PulsePlan Web

Next.js 15 PWA + Supabase. Часть проекта PulsePlan.

## Локальный запуск

```bash
cp .env.example .env.local
# заполните NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run dev
```

Открыть http://localhost:3000

## Деплой на Render

1. Запушьте репозиторий на GitHub.
2. В Render: **New → Blueprint** и выберите репозиторий (Render найдёт `render.yaml`).
3. Укажите переменные:
   - `NEXT_PUBLIC_SUPABASE_URL` — Project URL из Supabase.
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — publishable key (`sb_publishable_...`).
4. После деплоя в Supabase → Authentication → URL Configuration добавьте:
   - Site URL: `https://web-planer.onrender.com`
   - Redirect URL: `https://web-planer.onrender.com/auth/callback`
   - Redirect URL: `http://localhost:3000/auth/callback`

Build command: `npm ci && npm run build`  
Start command: `npm start`


## Google OAuth

1. В Google Cloud Console → APIs & Services → Credentials создайте OAuth Client ID (Web application).
   - Authorized JavaScript origins: `https://web-planer.onrender.com`, `http://localhost:3000`
   - Authorized redirect URI: `https://dkzqdqqriqkzsekekifu.supabase.co/auth/v1/callback`
2. В Supabase → Authentication → Providers → Google включите провайдер и вставьте Client ID/Secret.
3. В Supabase → Authentication → URL Configuration проверьте Site URL и redirect URLs (см. выше).

Без этих шагов Supabase вернёт `Unsupported provider: provider is not enabled`.
