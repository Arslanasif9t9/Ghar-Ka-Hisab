# Architecture — گھر کا حساب

## 1. Tech stack (exact, from package.json)
| Layer | Choice | Version |
|---|---|---|
| Framework | Expo + React Native (TypeScript) | expo ~57.0.7, react-native 0.86.0, react 19.2.3 |
| Navigation | Expo Router (file-based, `src/app/`) | ~57.0.7 |
| State + local store | Legend-State observables | @legendapp/state ^2.1.15 |
| Local persistence | AsyncStorage (Legend-State persist plugin) | @react-native-async-storage/async-storage 2.2.0 |
| Cloud DB/auth | Supabase (Postgres + RLS + anonymous auth) | @supabase/supabase-js ^2.110.7 |
| TTS (voice out) | expo-speech (`ur-PK`) | ~57.0.1 |
| OTA updates | expo-updates | ~57.0.8 |
| Fonts | Noto Nastaliq Urdu (text), Noto Naskh Arabic (numbers) | @expo-google-fonts/* |
| Icons | @expo/vector-icons (Ionicons) | ^15.0.2 |
| Icon/splash gen (dev tool) | @resvg/resvg-js | ^2.6.2 (devDependency) |
| AI backend | Vercel serverless function (`api/ask.js`, CommonJS) | Node |
| AI models | Google Gemini + Grok (xAI), multi-key fallback | via REST |

> NOTE: MMKV was intentionally avoided (Expo Go compatibility earlier). Zustand/TanStack not used —
> Legend-State covers state + cache + persistence.

## 2. Offline-first data flow
```
Ammi taps / writes
     │ (instant, optimistic)
     ▼
Legend-State store (store$)  ──persist──►  AsyncStorage  (source of truth on device)
     │ (background, silent)
     ▼
Sync engine (src/store/sync.ts) ──internet?──► Supabase (gkh_* tables)
     │ no  → stays local, retried every 15s / on app-active
     └ yes → pull (LWW) + push (upsert unsynced, mark synced)
```
- Every read/write hits the local store first — UI never waits on the network.
- `synced` flag per row; conflict resolution = last-write-wins on `updatedAt`; delete = soft
  (`deleted:true`).
- If Supabase not configured or offline → sync is a silent no-op. The app never blocks.

## 3. AI flow (chat + actions)
```
chat.tsx / dev.tsx  ──POST {question, data, today, keys[]}──►  Vercel /api/ask
                                                                    │
                            fallback chain: app keys (in order) → env keys
                            each: Gemini (multi-model) or Grok, quota → next key
                                                                    │
        ◄──── JSON: {type:"answer",text} | {type:"action",kind,payload} ────
chat.tsx:
  answer  → bubble + TTS
  action  → previewAiAction() → "کیا میں یہ کروں؟ ہاں/نہیں" → applyAiAction() on Yes
```
- `AiAction` type + `previewAiAction()` + `applyAiAction()` live in `src/store/db.ts`.
- Keys are stored **locally only** (`store$.dev.keys`), sent per-request. NOT synced to Supabase.

## 4. Folder & file map
```
Ghar-Ka-Hisab/
├─ app.json              Expo config (name, android.package com.gharkahisab.app, updates.url,
│                        runtimeVersion policy=appVersion, splash green #1B6B4C)
├─ eas.json              Build profiles: development / preview (APK, channel=preview) / production
├─ vercel.json           Vercel: framework null, output public/, install skip
├─ tsconfig.json         Path alias @/* → src/*
├─ package.json
├─ api/
│  └─ ask.js             AI serverless fn: multi-key Gemini+Grok fallback, Urdu prompt, JSON out
├─ public/
│  └─ index.html         Vercel placeholder page
├─ supabase/
│  └─ schema.sql         gkh_ tables + RLS + anon-auth policies
├─ docs/                 ← THIS documentation set
└─ src/
   ├─ app/               Expo Router routes
   │  ├─ _layout.tsx     Root: fonts, I18nManager.forceRTL(true), startSync()
   │  ├─ (tabs)/
   │  │  ├─ _layout.tsx  Bottom tabs: آج · کھاتہ · تلاش · اور
   │  │  ├─ index.tsx    Home (آج) — باقی, today, undo/redo, action buttons
   │  │  ├─ register.tsx کھاتہ — month/day view
   │  │  ├─ search.tsx   تلاش — item search
   │  │  └─ more.tsx     اور — settings + HIDDEN dev access (long-press header OR faint 🔧 icon)
   │  ├─ entry.tsx       نئی چیز — simplified add form (name + price + save)
   │  ├─ budget.tsx      بجٹ — set monthly opening budget
   │  ├─ notes.tsx       یادداشتیں — dated notes
   │  ├─ item.tsx        چیز کی تفصیل — one item's history
   │  ├─ chat.tsx        بات کریں — AI chat + action confirm/undo
   │  └─ dev.tsx         Developer Settings (ENGLISH ONLY) — AI keys, sync, data, app info
   ├─ components/
   │  └─ ui.tsx          <Ur> (Nastaliq RTL text) + <Num> (Western tabular digits)
   ├─ lib/
   │  ├─ format.ts       money(), num(), Urdu months/weekdays, dateUrdu, todayStr, ymOf, uid
   │  ├─ supabase.ts     client from EXPO_PUBLIC_SUPABASE_* (null if unset), supabaseConfigured
   │  └─ voice.ts        speakUrdu() (respects settings.voice), stopSpeaking()
   ├─ store/
   │  ├─ db.ts           CORE: store$, undo/redo, reads, writes, AI actions, seed, aiKeys()
   │  └─ sync.ts         Supabase outbox sync (ensureUid, pull, push, runSync, startSync)
   └─ theme/
      └─ tokens.ts       C (colors), CATEGORIES, UNITS, F (fonts)
```

## 5. Data model
### Local (`store$` in db.ts)
- `entries: Record<id, Entry>` — Entry: id, date, name, qty?, unit?, amount, category, person?,
  note?, createdAt, updatedAt, deleted?, synced?
- `budgets: Record<ym, Budget>` — ym ("YYYY-MM"), startAmount
- `notes: Record<id, DayNote>` — date, text
- `settings: {textScale, urduNumbers, voice}`
- `dev: {keys: ApiKey[]}` — ApiKey: {id, provider:'gemini'|'grok', key}  (local only, not synced)
- `seeded: boolean`

### Supabase tables (prefix `gkh_` — other tables in the project are untouched)
- `gkh_entries` (id, user_id, entry_date, name, qty, unit, amount, category, person, note,
  created_at, updated_at, deleted)
- `gkh_budgets` (id, user_id, ym, start_amount, updated_at)
- `gkh_notes` (id, user_id, note_date, text, updated_at, deleted)
- All rows scoped to anonymous-auth `user_id`; RLS = only own rows.
- ⚠️ Shared Supabase project also has unrelated tables (lailahassan_*). NEVER touch them.

## 6. RTL notes (important gotcha)
- `I18nManager.forceRTL(true)` is active (set in `src/app/_layout.tsx`).
- With forceRTL on: `flexDirection:'row'` renders RTL-natural (text right, number left) — this is
  what content rows use. `row-reverse` renders LTR — used ONLY for the numeric keypad in entry.tsx.

## 7. Environments & deploy
- **Run/test:** `npx expo start` (Metro). Personal env vars (REACT_NATIVE_PACKAGER_HOSTNAME,
  EXPO_TOKEN) live in `.env.local` (NOT `.env` — Expo rejects personal vars in `.env`).
- **APK build:** EAS `preview` profile → APK, channel `preview`. ⚠️ Always ask the user first.
- **OTA update:** `eas update --branch preview --environment preview --platform android`.
  MUST pass `--platform android` — web static-render breaks on `window is not defined`
  (Supabase/AsyncStorage at import). Android is the only target.
- **AI backend deploy:** git push to GitHub → Vercel auto-deploys `api/ask.js`.
- Repo: github.com/Arslanasif9t9/Ghar-Ka-Hisab · Vercel domain: https://ghar-ka-hisab.vercel.app
- EAS project id: ab6c8c84-daa8-4f22-8d8d-788be8b1f3cf · owner: arslan9t9

See also: [rules.md](rules.md), [memory.md](memory.md).
