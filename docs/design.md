# Design — گھر کا حساب (colors, theme, fonts, typography)

The look is modeled on the mother's paper register: cream paper, ink, and green for money.
All design tokens live in `src/theme/tokens.ts`. Shared text components in `src/components/ui.tsx`.

## 1. Color palette (`C` in tokens.ts)
| Token | Hex | Use |
|---|---|---|
| `bg` | `#F7F1E3` | app background (cream paper) |
| `surface` | `#FFFFFF` | cards, inputs |
| `ink` | `#211E17` | primary text |
| `soft` | `#726A58` | secondary text |
| `faint` | `#A99F88` | placeholders, hints |
| `green` | `#1B6B4C` | **primary** — باقی, money, save, splash/icon bg |
| `greenDeep` | `#134F38` | pressed/emphasis green |
| `greenSoft` | `#E7F0EA` | success chips |
| `blue` | `#27407F` | "pen ink" — mic, secondary action |
| `red` | `#B23B2E` | spend / destructive |
| `amber` | `#E1962F` | AI confirmation card accent |
| `line` | `#EADFC7` | hairline borders |
| `line2` | `#E1D4B6` | stronger borders |

### Category colors (`CATEGORIES`)
- گروسری `#5B8C51` · بل `#B27A2E` · فرد (فرد کا خرچ) `#3F5DA8` · متفرق `#8A8172`

## 2. Fonts (`F` in tokens.ts, loaded in `src/app/_layout.tsx`)
- **Urdu text — Noto Nastaliq Urdu:** `NotoNastaliqUrdu_600SemiBold` (reg),
  `_500Medium` (med), `_700Bold` (bold).
- **Numbers — Noto Naskh Arabic / system tabular:** `NotoNaskhArabic_600SemiBold`,
  `_500Medium`, `_700Bold`. (Numbers render as clean Western digits with `tabular-nums`.)

## 3. Typography components (always use these — never raw <Text> for content)
- `<Ur size color weight>` — Urdu: Nastaliq font, `writingDirection:'rtl'`, `textAlign:'right'`,
  generous `lineHeight = size * 1.9` (Nastaliq needs vertical room). weight: reg | med | bold.
- `<Num size color weight>` — Western digits: system font, `fontVariant:['tabular-nums']`,
  weights 600/800. Used for money and all numerals.
- The English dev screen (`dev.tsx`) uses plain `<Text>` (it is intentionally not Urdu).

## 4. Type scale (common sizes)
- Screen title: 22–24 bold. Section heading: 20 bold. Body: 16–18. Hint/caption: 12–14.
- باقی hero number: ~44. Keypad digits: ~30. Add-form amount: ~40.
- Nastaliq needs big line-height; keep `lineHeight` ≥ 1.6× on buttons so descenders aren't cut.

## 5. Layout & RTL
- forceRTL is ON. Content rows use `flexDirection:'row'` (→ text on right, number on left).
- The numeric keypad uses `flexDirection:'row-reverse'` so digits read left-to-right.
- Big touch targets: buttons ≥ 48–60px tall; keypad keys ~31% width, tall padding.
- Rounded corners (12–20), soft borders (`line`/`line2`), subtle green shadow on the باقی card.

## 6. Voice & motion
- TTS in Urdu (`ur-PK`, rate ~0.92) reads باقی, save confirmations, guidance. Respects the
  آواز مدد toggle (`settings.voice`).
- Navigation is WhatsApp-fast (Expo Router native stack/tabs); avoid heavy animations.

## 7. Iconography
- Ionicons via `@expo/vector-icons`. Green for primary actions, blue for mic, red for delete.
- App icon/splash: green `#1B6B4C` background. (Icon art is 📦 queued for replacement — see phases.md.)

See also: [Architecture.md](Architecture.md), [PRD.md](PRD.md).
