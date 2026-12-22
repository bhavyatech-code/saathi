# Saathi

Accessibility PWA for blind, deaf and mute users in India.

## Stack
- Frontend: React + Vite + Tailwind CSS (v4, via `@tailwindcss/vite`), installable PWA (`vite-plugin-pwa`)
- On-device: Web Speech API (speech synthesis + recognition), Tesseract.js (OCR)
- Later: FastAPI backend with faster-whisper (speech-to-text) and IndicTrans2 (Indic translation)

## Modes
- **Talk** (built): type text, speak it aloud, 12 quick phrases, "Show big" full-screen text.
- Planned: Listen (live captions), Read (camera OCR), more.

## Rules (must follow for every change)
1. **Large, high-contrast UI.** Black/near-black background, white or yellow text. Base font ≥ 20px. Never convey meaning by colour alone.
2. **Touch targets ≥ 48×48px.** Use the `min-h-12 min-w-12` (48px) utilities or larger, with spacing between targets.
3. **Every control labelled for TalkBack.** Visible text or `aria-label` on every button/input; `aria-pressed` on toggles; status changes announced with `announce()` from `useI18n()` (one shared `aria-live` region). Decorative icons/emoji get `aria-hidden="true"`. Visible focus rings.
4. **No paid APIs.** Only free, open-source or browser-built-in services. Self-hosted models only for the backend.
5. **Fully bilingual: Hindi and English.** Every mode must follow this:
   - No UI text in components. Every string (labels, buttons, hints, errors, TalkBack announcements, phrases) lives in `src/i18n/en.js` **and** `src/i18n/hi.js` under the same key; read it with `const { t } = useI18n()`. Dev mode logs an error if the keys differ.
   - One language switch in the header controls UI text, content (phrases) and the voice for app-provided text (`hi-IN` / `en-IN`). No per-mode language toggles.
   - User-typed (or other free) text is spoken in the voice matching its script, whatever the switch says: `textLang(text, lang)` → Devanagari = `hi-IN`, Latin = `en-IN`.
   - Default: Hindi if the phone's language starts with `hi`, else English; the choice is saved in `localStorage` (`saathi.lang`). `<html lang>` follows it.
   - Any element whose text may be in the other language (user-typed text, OCR or caption output, language names) gets its own `lang` attribute; for free text use `textLang(text, lang)`.
   - Hindi strings are Devanagari only, never Latin-script English words, so TalkBack's Hindi voice reads them correctly. Prefer plain everyday Hindi; keep wording gender-neutral where the speaker's gender is unknown (e.g. "मैं बोलने में असमर्थ हूँ").
   - Numbers that must be read digit by digit (phone numbers like 112) use a phrase `{ text, say }` pair.
   - Devanagari renders in bundled Noto Sans Devanagari at the same font size as English; don't shrink Hindi text.

## Commands
- `npm run dev` — dev server
- `npm run build` — production build (generates service worker)
- `npm run preview` — serve the build

## Layout
- `src/modes/` — one component per mode
- `src/components/` — shared UI
- `src/i18n/` — `en.js`, `hi.js` (all text, same keys) and `index.jsx` (provider, `useI18n`, `textLang`)
- `src/lib/` — browser API wrappers (speech, etc.)
- `public/` — icons (`icon.svg`, `icon-192.png`, `icon-512.png`)
