# Memory — گھر کا حساب (progress log & current state)

> Living log. Update this whenever you complete a unit of work: what, which file(s), when.
> Dates are absolute (project timezone). Newest at top of each section.

## Current state (as of 2026-07-22)
- **App:** functionally complete for daily use. Installed APK is on the mother's phone.
- **Latest OTA shipped:** branch `preview`, runtime `1.0.0`, platform android,
  update group `1fd9c8c3-2f3a-4e26-b32e-a9ea03510c68` (commit `7d376ad`) — "Stronger AI +
  Gemini/Grok fallback keys, dev key manager, voice hints". Reaches the phone on app restart.
- **AI backend:** deployed on Vercel (`api/ask.js`) via git push. Multi-key Gemini+Grok fallback.
- **Currently working file(s):** documentation set in `docs/` (this file was just created).
  No app source file is mid-edit.

## ⚠️ Open item needing the user
- The Vercel env Gemini key is **quota `limit: 0`** (free tier exhausted) — AI can't answer until
  a fresh key is added. Plan (user's choice): user adds Gemini/Grok key(s) in the in-app
  **Developer Settings** screen after this OTA lands. No redeploy needed.

## 📦 Queue (needs a new APK build + reinstall — ASK USER FIRST)
1. **App icon** replacement (native asset).
2. **One-tap in-app voice STT** native module (expo-speech-recognition / @react-native-voice/voice).
Bundle both into ONE build → one reinstall.

## Completed log
### 2026-07-22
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
