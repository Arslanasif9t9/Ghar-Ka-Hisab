# Phases — گھر کا حساب

Status legend: ✅ done · 🟡 partial/workaround · 📦 queued (needs APK rebuild) · ⬜ future

## Phase 0 — Plan & setup ✅
- Requirements gathering from 5 register photos; app name "گھر کا حساب" chosen.
- plan.md + plan.html (screen mockups) approved.
- Expo + Expo Router + TypeScript scaffold, RTL (forceRTL), fonts, theme tokens.
- `.env` / `.env.local` wired; repo pushed to GitHub; Vercel connected.

## Phase 1 — Core register (offline-first) ✅
- Home (آج): باقی card (tap→TTS), today's entries, day/month totals.
- Add entry (نئی چیز): simplified to name + price + save.
- Register (کھاتہ), Search (تلاش), Item history (تفصیل).
- Monthly budget (بجٹ) → باقی auto-computes.
- Notes (یادداشتیں). More (اور): text size, voice toggle, data-safe status.
- Legend-State store + AsyncStorage persistence. Undo/redo (20 levels).

## Phase 2 — Cloud sync ✅
- Supabase gkh_ tables + RLS + anonymous auth.
- Outbox sync engine (`sync.ts`): pull (LWW) + push (unsynced), 15s interval + on app-active.
- Verified: offline add → reconnect → auto-sync; data isolated per anon user.

## Phase 3 — AI helper ✅ (backend deployed)
- Vercel `api/ask.js`: Urdu prompt, returns JSON answer OR action.
- Chat (بات کریں): answers (bubble+TTS); actions gated by "کیا میں یہ کروں؟ ہاں/نہیں"; undo after.
- Actions: add / delete / update / set_budget / add_note (`previewAiAction` + `applyAiAction`).

## Phase 4 — AI robustness + admin ✅ (shipping via OTA)
- **Multi-key fallback chain**: app keys (dev screen, ordered) → env keys; key/quota fail → next.
- **Two providers**: Gemini + Grok (xAI, OpenAI-compatible).
- **Stronger prompt**: auto category/date detection, computes answers from data.
- **Developer Settings (English)**: AI key manager (add/delete/reorder/test), sync, data, info.
- Hidden dev access: long-press "اور" header OR faint 🔧 icon in the More header.
- ⚠️ Known issue at time of writing: the Vercel env Gemini key shows quota `limit: 0`
  (free-tier exhausted). Fix = add fresh key(s) in the dev screen. Fallback code itself works.

## Phase 5 — Voice input ✅ (v1.1.0)
- ✅ **One-tap in-app speech-to-text** via `expo-speech-recognition` (native), Urdu `ur-PK`.
  App's own mic → speak → text, in the Add form and the AI chat. Mic shows a listening state.
- ✅ Guarded (`src/lib/stt.ts`): if the native module isn't available it silently falls back to
  focusing the field so the phone keyboard's mic (Gboard Urdu voice typing) can be used. No crash.

## Phase 6 — Icon & packaging ✅ (v1.1.0)
- ✅ **New app icon** — cream "home + ledger lines" on green (register metaphor). All variants
  (icon, adaptive fg/bg/mono, splash, favicon) rendered via `scripts/render-icons.cjs`.
- ✅ Built as APK (EAS preview profile), version 1.1.0.
- ⬜ Optional future: Play Store release (production profile → app-bundle).

## Phase 7 — AI v2 ✅ (OTA, post-v1.1.0)
- ✅ Conversation history sent with every question (last 10 messages) → follow-ups work.
- ✅ Multi-action: `{type:"actions",items:[...]}` — one sentence, many adds/deletes.
- ✅ Auto-accept toggle ("خودکار") in chat header — apply without confirmation (undo stays).
- ✅ Mic silence timeout ~3s (androidIntentOptions in stt.ts). Search/Notes mics use real STT.
- ✅ Placeholders de-confused ("مثلاً چاول" → "یہاں چیز کا نام لکھیں").

## Nothing queued
All previously-queued items shipped in v1.1.0. Future changes go through a fresh Claude session
using master-prompt.txt (and ALWAYS ask before an APK build).

See also: [memory.md](memory.md) for exact completion log and the current APK link.
