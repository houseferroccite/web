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
   - Site URL: `https://<ваш-сервис>.onrender.com`
   - Redirect URL: `https://<ваш-сервис>.onrender.com/auth/callback`

Build command: `npm ci && npm run build`  
Start command: `npm start`
