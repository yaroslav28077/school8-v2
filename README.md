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

## Перевірка публічних сторінок

Запустіть `npm run dev -- --port 3000`. У другому терміналі з Python, Playwright та Chromium виконайте `python tests/design.py`. Для окремих перевірок можна додати аргументи `nav`, `hero` або `content`. Змінна `CHROMIUM` задає шлях до браузера. За замовчуванням використовується `/usr/bin/chromium`.

Щоб перевірити стилі після `npm run build`, запустіть `python -m http.server 4316 --bind 127.0.0.1 --directory dist/client` та в іншому терміналі виконайте `SITE_URL=http://127.0.0.1:4316 python tests/design.py`. Перевірка охоплює статичні сторінки. Запити до зовнішніх сервісів заблоковано, форму звернення тест не надсилає.

## Мініатюра гімназії

Форма корпусу змодельована за ескізом випускника та фотографіями. З боку подвір’я ліворуч виступає актова зала, посередині розташовані двоє дверей зі сходовими вікнами, а праворуч видно коротший виступ. На короткому торці актової зали розташовані сходи з червоною металевою обшивкою. На довгій стіні з боку подвір’я біля внутрішнього кута є червоні двері. З боку подвір’я під великими вікнами зали є ряд менших матових вікон. Вуличний фасад має два ряди високих вікон. Пропорції, конструкція сходів і розташування частини бічних вікон приблизні.

Редагована сцена [design/campus.blend](design/campus.blend) створена у Blender 4.3.2. На кадрах 1, 7 та 25 камера показує фасад під кутом, головний вхід і шкільне подвір’я. Між ними є ще 22 позиції для плавного повороту. Зображення для сайту лежать у `public/assets/campus/`. Для запуску Astro достатньо цих файлів.

Щоб оновити мініатюру після редагування сцени, виконайте з кореня репозиторію команду нижче. Вона створить 25 WebP у вказаному каталозі та замінить файли з такими самими іменами.

```bash
blender -b design/campus.blend --python-exit-code 1 --python design/render.py -- public/assets/campus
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
- `/admin/` — панель швидкого доступу. Пошук працює за назвою й адресою сторінки. Прямий вхід у Sveltia CMS — `/admin/editor/`. Редактор завантажується з цього сайту, а мова залежить від налаштувань браузера.
- `public/admin/config.yml` — форми редактора та налаштування конвертації зображень у WebP. Для локальної роботи в Chromium виберіть «Працювати з локальним репозиторієм» і відкрийте корінь копії проєкту з текою `.git`. Збереження в цьому режимі змінює локальні файли. Для публікації через GitHub використовуйте сайт на домені з налаштованим OAuth і доступ до запису в гілку `main`.
- `public/assets/`, `public/books/` — статичні ресурси (кожний файл менше 25 MiB).
