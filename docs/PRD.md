# PRD — گھر کا حساب (Ghar Ka Hisab) · Mother Home System

## 1. One-line
An **Urdu-only, offline-first Android app** that digitizes a mother's handwritten monthly
household-budget register (copy), so she can add expenses, see the remaining balance (باقی),
search past purchases, and talk to an AI helper — all in Urdu, with big text, big buttons,
and voice.

## 2. Who it is for (target user)
- **Primary user:** The developer's mother, ~50–55 years old, Pakistan.
  - Cannot read/type/use phones well. Reading is hard, typing is hard.
  - Currently keeps the whole home budget by hand in a paper register (copy).
  - Must NEVER see loading spinners, errors, English, or anything "technical".
- **Secondary user (admin):** The son (developer). Uses a hidden **Developer Settings**
  screen to manage AI keys, sync, data. This one screen — and only this one — is in English.

## 3. Problem being solved
The paper register has two pain points:
1. **Writing is slow** — every item, adding up totals, computing the decreasing باقی by hand.
2. **Finding is hard** — "chawal pichli dafa kab, kitne mein liya?" means flipping the whole
   register, often landing on the wrong month.

## 4. The register format (design foundation — from 5 real photos)
- Each month starts with a **budget** (e.g. 50000). Each day's spend is subtracted to show the
  **باقی رقم** (remaining): 50000 → 40000 → 39200 → 38760 → 37300 …  ← her core mental model.
- Under each date: that day's entries. Entry = **item name + price**; quantity sits with the
  name ("پیاز 2 کلو", "انڈے 5 عدد").
- Categories seen: گروسری (groceries/veg/meat/milk/flour), بل (bijli/gas/net bill),
  فرد کا خرچ (a person's expense — ارسلان/سفیان…), متفرق (soap, daily pocket money).
- Margin notes with dates ("مہمان آئے", "فیضان آیا").

## 5. Core principles (non-negotiable)
1. **Urdu ONLY** for the mother. No English anywhere she can see. Full RTL.
2. **Numbers are Western** (1,2,3,4) — NOT Urdu numerals (۱۲۳). (User changed this mid-project.)
3. **Offline-first** — everything instant on device; save local first; sync to Supabase in the
   background when internet exists; works offline for days; she never sees a failure.
4. **Bilkul simple** — large text/buttons, minimal options. The Add form is deliberately just
   name + price + save.
5. **Voice** — TTS reads things aloud (she's a non-reader); speak-to-write for input.

## 6. Features
### Done / shipping
- **Home (آج):** big باقی card (tap = speak it), today's date, today's total, today's entries
  (long-press to delete), buttons: نئی چیز, بول کر لکھیں, بات کریں (AI). Undo/redo (↶↷, 20 levels).
- **Add entry (نئی چیز):** simplified — only "کیا چیز؟" (name + big mic) + suggestions +
  "کتنے کی؟" (big keypad) + big "محفوظ کریں". Category defaults to گروسری.
- **Register (کھاتہ):** month view, day blocks, totals, باقی.
- **Search (تلاش):** find an item's full history (when, price, qty).
- **Item history (تفصیل):** every purchase of one item over time.
- **Monthly budget (بجٹ):** set/edit the opening budget → باقی auto-computes.
- **Notes (یادداشتیں):** dated freeform notes.
- **More (اور):** text size, voice on/off, باقی, data-safe status. Hidden dev access.
- **AI chat (بات کریں):** ask questions in Urdu (answered from data), OR command actions
  (add/delete/update/set_budget/add_note). **Every action shows "کیا میں یہ کروں؟ ہاں/نہیں"
  confirmation before it runs.** After apply, undo is available.
- **Developer Settings (English, hidden):** AI key manager (Gemini + Grok, fallback order,
  add/delete/reorder, Test), Supabase status + force sync, data export/reseed/clear, app info.
- **Cloud sync:** anonymous Supabase auth, offline outbox, last-write-wins, soft delete.

- **One-tap Urdu voice (native STT)** ✅ v1.1.0 — tap the app's own mic → speak → text, in the
  Add form and AI chat (expo-speech-recognition, `ur-PK`, guarded fallback to keyboard mic).
  ✅ AI-v2 OTA: also in Search + Notes; silence window ~3s so she has time to think.
- **New app icon** ✅ v1.1.0 — cream "home + ledger lines" on green.
- **AI v2** ✅ (OTA): conversation history (follow-ups understood), multi-action in one
  sentence ("چاول 560 اور دودھ 100 لکھو"), and a "خودکار" auto-accept toggle in the chat
  header (apply without asking; undo always available; default OFF).

### Future (not built — for a later session)
- Even smarter AI (multi-item add, summaries, alerts), more languages/voices, Play Store release.

## 7. Success criteria
- Mother can add an expense in < 10 seconds without help.
- She can hear the باقی and any item's last price by tapping.
- Data never lost (local + cloud); she never sees an error/spinner.
- Son can add/rotate AI keys without redeploying anything.

See also: [Architecture.md](Architecture.md), [phases.md](phases.md), [design.md](design.md),
[rules.md](rules.md), [memory.md](memory.md).
