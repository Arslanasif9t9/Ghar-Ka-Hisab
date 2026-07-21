# گھر کا حساب (Ghar Ka Hisab) — Mother Home System

Ammi ke haath-likhe budget register ka digital, **Urdu-only, offline-first** mobile app.
React Native (Expo) + Supabase.

## Chalana (development)

```bash
cd Ghar-Ka-Hisab
npm install          # pehli dafa
npx expo start       # QR aayega
```
Phone par **Expo Go** (Play Store) → QR scan (phone + laptop same WiFi).
Agar pehli baar layout LTR lage to Expo terminal mein `r` daba kar reload karein (RTL lag jayega).

## Screens
- **آج** (Home) — باقی رقم, aaj ka خرچہ, aaj ki cheezein, نئی چیز / بول کر لکھیں
- **نئی چیز** — naam + تعداد/اکائی + قسم + bada keypad (voice: keyboard mic)
- **کھاتہ** (Register) — din-ba-din, dن ka total + running باقی
- **تلاش** (Search) — "چاول کب لیا" + آواز
- **اور** — بجٹ, یادداشتیں, لکھائی کا سائز, آواز مدد
- **چیز کی تفصیل** — kisi cheez ki poori history
- **Developer Settings** — "اور" header ko **دبا کر رکھیں** (long-press) → keys/sync/data/export

Numbers Western (1,2,3) · text Urdu (Noto Nastaliq) · RTL · long-press koi entry → حذف.

## Offline-first
Sab kuch foran **device par** (Legend-State + AsyncStorage). Internet ho to background mein
Supabase par khud sync (`src/store/sync.ts`), na ho to local queue mein — internet aate hi upload.
Keys na hon to sync bilkul band, app phir bhi poori chalti hai.

## Keys (.env)
`.env` bharein (Developer Settings se status dekh sakte hain):
```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_PROJECT_REF=
SUPABASE_ACCESS_TOKEN=
SUPABASE_DB_PASSWORD=
GEMINI_API_KEY=       # future AI
```
Supabase tables/RLS: `supabase/schema.sql` (keys aane par apply hoga).

## APK banana (EAS cloud build)
Local Android SDK ki zaroorat nahi — cloud par banega:
```bash
npx eas-cli login                              # apna Expo account
npx eas-cli build -p android --profile preview # APK link milega
```
`preview` = installable **APK** (WhatsApp par bhej kar install). `production` = Play Store AAB.

## Future
- AI chat (Urdu voice) — Gemini, serverless function (design ready)
- Voice STT in-app — EAS dev build
