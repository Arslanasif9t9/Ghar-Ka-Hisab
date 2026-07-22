# Rules — گھر کا حساب (do / avoid / boundaries)

These are hard rules. Breaking them breaks the product's promise to a non-technical user.

## 1. Language & UX (mother-facing)
- ✅ **Urdu only** on every mother-facing screen. Full RTL.
- ✅ **Western numerals** (1,2,3,4) everywhere. NEVER Urdu numerals (۱۲۳).
- ✅ Big text, big touch targets, minimal options. When in doubt, remove options.
- ✅ The Add form stays **name + price + save**. Do NOT re-add qty/unit/category pickers to it.
- ❌ No English, no spinners, no error dialogs, no "technical" words on mother-facing screens.
- ❌ Never show a raw network/error state to her. Fail silently, keep local data, retry later.
- **Exception:** `src/app/dev.tsx` (Developer Settings) is **English only** — it is the son's
  admin screen and must NOT be translated to Urdu.

## 2. Offline-first (never block the UI)
- ✅ Read/write local store first; sync in the background.
- ✅ Sync must be a silent no-op when unconfigured/offline.
- ❌ Never `await` a network call in a way that blocks a user action.
- ❌ Never lose data — local persist is the source of truth; cloud is a copy.

## 3. Build vs OTA (know what needs a reinstall)
- ✅ **OTA-able (via `eas update`, no reinstall):** JS/TS screens, logic, prompts, styles,
  and anything in `api/*` (Vercel, deployed separately by git push).
- ❌ **NOT OTA-able (needs new APK + reinstall):** app icon, splash, app name, package id,
  adding/removing native modules (e.g. a speech-to-text library), app.json native config,
  new native permissions.
- **ALWAYS ask the user before starting an EAS APK build.** Every time, no exceptions.
- When a change needs a rebuild, put it in the queue (see memory.md) and tell the user.
- OTA command MUST include `--platform android` (web export fails: `window is not defined`).

## 4. AI boundaries (safety)
- ✅ AI may propose add/delete/update/set_budget/add_note — but the app MUST show
  "کیا میں یہ کروں؟ ہاں/نہیں" and only act on explicit Yes (`applyAiAction`).
  **Exception (user-approved):** the "خودکار" (auto-accept) toggle in the chat header
  (`settings.autoAccept`, default OFF) applies actions without asking. Undo must ALWAYS remain.
- ✅ Multi-action responses (`{type:"actions",items:[...]}`) are allowed; the confirm card
  lists all of them and one ہاں applies all.
- ✅ Every applied action is undoable (snapshot-based undo/redo, 20 levels).
- ✅ AI answers must be computed from the passed data, not guessed.
- ❌ AI never mutates data directly without the confirmation gate.
- ❌ Do not send more than needed to the AI (entries are sliced; keep payload ≤ ~12k chars).

## 5. AI keys
- ✅ Keys are a **fallback chain**: app-provided keys (dev screen, in order) first, then env keys.
  Key fails or hits quota → try next key. Providers: Gemini, Grok (xAI).
- ✅ Keys entered in the dev screen are stored **locally only** (`store$.dev.keys`) and sent per
  request. NEVER sync keys to Supabase or commit them to git.
- ✅ Env fallback var names (Vercel): GEMINI_API_KEY..GEMINI_API_KEY_5, GROK_API_KEY /
  GROK_API_KEY_2 / GROK_API_KEY_3 / XAI_API_KEY. Optional GEMINI_MODEL / GROK_MODEL.
- ❌ Never hardcode a real key in source. Never print full keys in logs/UI (mask them).

## 6. Supabase (shared project — be careful)
- ✅ Only ever create/modify tables prefixed `gkh_`.
- ❌ NEVER read, alter, or drop other tables in the project (e.g. lailahassan_*). They belong to a
  different app in the same Supabase project.

## 7. Libraries
- ✅ Prefer what's already installed (see Architecture.md). Legend-State for state/persist,
  expo-speech for TTS, Ionicons for icons, Supabase-js for cloud.
- ✅ For Expo, read the exact versioned docs (SDK 57) before adding native modules —
  https://docs.expo.dev/versions/v57.0.0/  (repo AGENTS.md says the same).
- ❌ Do not add MMKV (compatibility choice). Do not add Zustand/Redux/TanStack (unnecessary).
- ❌ Do not add a native module and then try to ship it via OTA — it needs a rebuild.

## 8. Error handling
- ✅ Wrap network/AI/voice in try/catch; degrade gracefully to a calm Urdu message for the mother.
- ✅ Sync errors are swallowed and retried; surfaced only in the (English) dev screen.
- ✅ `speakUrdu` respects `settings.voice`; wrap Speech calls in try/catch.

## 9. Tooling / environment gotchas (Windows)
- Working dir: `F:\Work\Mobile Apps\Mother Home System\Ghar-Ka-Hisab`.
- Personal env vars go in `.env.local`, NOT `.env` (Expo refuses personal vars in `.env`).
- If the Write tool is intermittently blocked in the git repo, write to a temp dir then `cp`.
- Run `npx tsc --noEmit` before shipping an OTA to catch type errors.

See also: [Architecture.md](Architecture.md), [phases.md](phases.md), [memory.md](memory.md).
