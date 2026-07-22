# Memory — گھر کا حساب (progress log & current state)

> Living log. Update this whenever you complete a unit of work: what, which file(s), when.
> Dates are absolute (project timezone). Newest at top of each section.

## Current state (as of 2026-07-22)
- **App:** feature-complete for v1. **Final APK = v1.1.0** (build `7768e100`, below).
- **Latest APK (v1.1.0, install this):**
  https://expo.dev/artifacts/eas/EhsxpIGuAc7DqcE0sA5-VioZhYmgzjKaArqgtTw8Xn4.apk
  Contains: new home+ledger app icon, one-tap Urdu voice (native STT), + everything prior.
  Runtime version is now `1.1.0` (native module added). In-place update over 1.0.0 (data safe).
- **AI backend:** deployed on Vercel (`api/ask.js`) via git push. Multi-key Gemini+Grok fallback.
- **Currently working file(s):** none mid-edit. Last work = final v1.1.0 build + docs update.

## ⚠️ Open item needing the user
- **AI works but the single free Gemini key is rate-limited** (~20 requests/min shared across
  models on the free tier). Under quick/burst use it replies "تھوڑی دیر بعد دوبارہ کوشش کریں".
  Backend now tries all Gemini models per key (each model has its own quota) — helps, but all
  models share the same project's per-minute cap. **Real fix: add a 2nd/3rd key** (different
  Google project, or a Grok key) in **Developer settings** → combined quota + the strong
  gemini-2.5-flash stays available (better action quality). This is the user's to do.
- **Developer settings is now clearly findable:** a visible **"Developer settings · AI keys"**
  button at the BOTTOM of the More (اور) screen (English label, so the mother ignores it), plus
  the brighter 🔧 gear in the More header and the long-press-header shortcut.

## Queue — nothing pending
- App icon: ✅ done (new home+ledger icon in v1.1.0).
- One-tap voice STT: ✅ done (expo-speech-recognition, guarded, in v1.1.0).
- Future changes: the user will bring them to a fresh Claude session (see master-prompt.txt).

## Completed log
### 2026-07-22 (evening — AI v2 OTA: history, multi-action, auto-accept, mic timing)
- ✅ **AI conversation history** — `chat.tsx` now sends the last 10 messages as `history[]`;
  `api/ask.js` includes them in the prompt so follow-ups ("اسے حذف کرو", "اور دودھ بھی") work.
- ✅ **Multi-action AI** — new response shape `{type:"actions",items:[{kind,payload},...]}`.
  One sentence can add/delete several items. `chat.tsx` normalizes single/multi into a list,
  previews all, shows ONE combined "کیا میں یہ N کام کروں؟" card (ہاں، سب کریں / نہیں).
- ✅ **Auto-accept toggle** — "خودکار" pill in the chat header (flash icon). ON = actions apply
  without asking (still undoable via ↶). Persisted as `settings.autoAccept` (default OFF).
- ✅ **Mic silence window 1s → ~3s** — `stt.ts` passes `androidIntentOptions`
  (COMPLETE/POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS=3000, MINIMUM_LENGTH=4000). JS-level, OTA-safe.
- ✅ **Placeholder fix** — "مثلاً چاول" confused the mother (she thought چاول was already written).
  Now: entry/search = "یہاں چیز کا نام لکھیں", notes = "یہاں یادداشت لکھیں".
- ✅ **Real voice in Search + Notes** — their mics now use the guarded `useDictation()` too.
- ✅ Stronger Urdu prompt (ڈیڑھ سو=150 etc., shorter kinder answers, history rules).
- ✅ `npx tsc --noEmit` clean. Shipped via git push (Vercel) + `eas update` (Android OTA).

### 2026-07-22 (final v1.1.0 build)
- ✅ **New app icon** — cream "home + 3 ledger lines" on green gradient (register metaphor).
  Rendered via `scripts/render-icons.cjs` (@resvg/resvg-js) → icon.png, adaptive
  foreground/background/monochrome, splash-icon.png, favicon.png. Verified visually.
- ✅ **One-tap Urdu voice (native STT)** — added `expo-speech-recognition` (v56.0.1), config
  plugin in app.json (mic permission + Google speech package). `src/lib/stt.ts` = guarded
  `useDictation()` hook (falls back silently if native module unavailable → keyboard mic).
  Wired into `entry.tsx` (Add form mic) and `chat.tsx` (AI mic); mic turns red + stop icon
  while listening. Lang `ur-PK`.
- ✅ **Version bump 1.0.0 → 1.1.0** (native change → new runtimeVersion, clean OTA separation).
- ✅ **EAS APK build (preview profile)** build id `7768e100-7881-43bd-8c5e-467f5d999f83` →
  FINISHED. Same keystore as before (in-place update). Commit `89aeef7`.

### 2026-07-22 (earlier today)
- ✅ Created `docs/` documentation set: PRD, Architecture, rules, phases, design, memory
  + `master-prompt.txt` at project root.
- ✅ Published Android OTA (see "Latest OTA shipped" above). Note: OTA export MUST use
  `--platform android` — `--platform all` fails on web static render (`window is not defined`
  from Supabase/AsyncStorage at import).
- ✅ AI upgrade shipped (files below):
  - `api/ask.js` — rewritten: multi-key fallback chain (app keys → env keys), Gemini + Grok
    (xAI) providers, quota→next-key short-circuit, stronger Urdu prompt (auto category/date,
    computes from data). Deployed via git push (commit `7d376ad`).
  - `src/store/db.ts` — added `ApiKey` type, `store$.dev.keys` (local-only), and
    `aiKeys()/addAiKey()/removeAiKey()/moveAiKeyUp()`.
  - `src/app/dev.tsx` — rebuilt Developer Settings (English): AI KEYS section (add/delete/reorder,
    provider toggle Gemini/Grok, masked display, "Test AI now"), plus existing sync/data/app info.
  - `src/app/chat.tsx` — sends `keys[]` in the AI request; mic speaks keyboard-mic guidance.
  - `src/app/entry.tsx` — mic speaks keyboard-mic guidance + a small hint line.
  - `src/app/(tabs)/more.tsx` — added a faint 🔧 dev icon in the header (long-press still works).
- ✅ `npx tsc --noEmit` clean before shipping.

### Earlier (pre-2026-07-22, from prior sessions)
- ✅ APK built via EAS (preview profile) and delivered:
  https://expo.dev/artifacts/eas/bRZ5UQ1iGoA8QBJ6Ezj_afYocXgthtLeTj0rm4o7dhk.apk
  (contains simplified Add form, AI actions with Accept/Reject confirm, undo/redo, OTA support).
- ✅ AI action mode with "کیا میں یہ کروں؟ ہاں/نہیں" confirmation + undo/redo (20 levels).
- ✅ Simplified Add form to name + price + save.
- ✅ Offline-first sync (Supabase gkh_ tables, anon auth, RLS) built and end-to-end tested.
- ✅ All core screens (Home, Register, Search, Item, Budget, Notes, More, Chat, Dev).
- ✅ RTL, fonts, theme, Western numerals, TTS.
- ✅ plan.md / plan.html approved; repo on GitHub; Vercel connected; EAS configured (OTA).
- ✅ Ghar-Ka-Hisab-COMPLETE-INFO.txt (full usage guide) in the PARENT folder.

## Where things live (quick pointers)
- Project: `F:\Work\Mobile Apps\Mother Home System\Ghar-Ka-Hisab`
- Secrets: `.env` (Supabase URL/anon/ref/token/db-pw, GEMINI_API_KEY, EXPO_PUBLIC_AI_URL) and
  `.env.local` (REACT_NATIVE_PACKAGER_HOSTNAME, EXPO_TOKEN). BOTH gitignored. Do not commit/print.
- Info/usage guide + plan files: PARENT folder `F:\Work\Mobile Apps\Mother Home System\`.
