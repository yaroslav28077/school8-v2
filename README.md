# Українська класична гімназія Лубенської міської ради — Живий Кампус v2

Офіційний сайт гімназії (`https://lubny-ukg.co.ua`) на стеку **Astro + Sveltia CMS + Cloudflare (100% безкоштовний тариф)**.

## Локальний запуск

```bash
npm install
npm run dev
```

Перевірка типів і збірка:

```bash
npm run check
npm run build
```

Локальна перевірка разом із Cloudflare API (`/api/appeal`, `/api/auth`, `/api/callback`):

```bash
cp .dev.vars.example .dev.vars
npx wrangler dev
```

## Змінні середовища (Cloudflare Dashboard)

- `PUBLIC_TURNSTILE_SITE_KEY` — публічний ключ віджета Turnstile (build-time).
- `TURNSTILE_SECRET_KEY` — секретний ключ Turnstile (runtime secret).
- `TURNSTILE_HOSTNAMES` — дозволені домени через кому (`lubny-ukg.co.ua`).
- `RESEND_API_KEY` — API-ключ Resend (безкоштовний тариф) для відправки листів зі сторінки `/appeal/`.
- `APPEAL_TO_EMAIL` — адреса отримувача (`school8lub_@ukr.net`).
- `RESEND_FROM_EMAIL` — верифікована адреса відправника в Resend.
- `GITHUB_CLIENT_ID` і `GITHUB_CLIENT_SECRET` — дані GitHub OAuth App (Callback URL: `https://lubny-ukg.co.ua/api/callback`) для входу адміністрації в `/admin/` (Sveltia CMS).

## Структура проєкту

- `src/content/pages/` — 48 сторінок у Markdown + типізовані YAML-блоки (`src/content.config.ts`).
- `src/content/news/` — стрічка новин гімназії.
- `src/data/` — конфігурація сайту (`site.json`, `navigation.json`, `bellSchedule.json`, `urgentBanner.json`).
- `src/pages/api/` — серверні ендпоінти Cloudflare (`appeal.ts`, `auth.ts`, `callback.ts`).
- `public/admin/` — Sveltia CMS з українським інтерфейсом і авто-конвертацією зображень у WebP.
- `public/assets/`, `public/books/` — статичні ресурси (кожний файл менше 25 MiB).
