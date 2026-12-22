# Saathi

Accessibility PWA for blind, deaf and mute users in India.

## Stack
- Frontend: React + Vite + Tailwind CSS (v4, via `@tailwindcss/vite`), installable PWA (`vite-plugin-pwa`)
- On-device: Web Speech API (speech synthesis + recognition), Tesseract.js (OCR)
- Later: FastAPI backend with faster-whisper (speech-to-text) and IndicTrans2 (Indic translation)

## Modes
- **Talk** (built): type text, speak it aloud, 12 quick phrases, "Show big" full-screen text.
- **Listen** (built): live captions with Web Speech recognition (continuous + interim, auto-restart after Chrome's silence timeout, size slider, Clear/Copy). Needs internet in Chrome.
- **Read** (built): photo → on-device OCR (Tesseract.js, `eng+hin`, LSTM, fast models) → large editable text → speech. Auto-read on by default, speed slider. Quality gate: mean confidence < 30, or `src/lib/ocrQuality.js` judges it gibberish (per-word confidence < 50 ignored; unclear if more than half of all words were ignored or more than half of the rest fail word checks) → hide the guess and say "Could not read clearly"; mean 30–60 → warn, then read. The displayed text always keeps every word (never silently drop words from medicine labels). Medicine safety note always shown.
  - Tesseract is lazy-loaded (`import('tesseract.js')`) when the Read tab first opens. Worker, cores and models are self-hosted under `/tesseract/` and **not precached**: Workbox `globIgnores` + a `CacheFirst` runtime cache (`saathi-ocr`), so the install stays light and Read works offline after first use.
  - `public/tesseract/lang/*.traineddata.gz` (tessdata_fast, gzipped) are committed; `worker.min.js` and `core/` are copied from node_modules by `scripts/copy-tesseract.mjs` (runs before dev and build) and git-ignored.
  - Photos never leave the phone. Don't add any upload or server OCR without updating the README Privacy section.
- Planned: Translation, Video subtitles, Conversation mode.
- Adding a mode: add its id to `MODES` in `src/components/ModeTabs.jsx`, a `modes.<id>` label in both i18n files, and a `tabpanel` in `App.jsx`. Modes stay mounted (hidden), so a mode that uses the mic or camera must stop when its `active` prop goes false.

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
   - Any element whose text may be in the other language (user-typed text, OCR or caption output, language names) gets its own `lang` attribute; for free text use `textLang(text, lang)` (majority script: more Devanagari than Latin letters → `hi`).
   - Hindi strings are Devanagari only, never Latin-script English words, so TalkBack's Hindi voice reads them correctly. Prefer plain everyday Hindi; keep wording gender-neutral where the speaker's gender is unknown (e.g. "मैं बोलने में असमर्थ हूँ").
   - Strings with variable parts use `{name}` placeholders filled with `fmt(str, vars)`; both languages must use the same placeholders.
   - Numbers that must be read digit by digit (phone numbers like 112) use a phrase `{ text, say }` pair.
   - Devanagari renders in bundled Noto Sans Devanagari at the same font size as English; don't shrink Hindi text.

## Commands
- `npm run dev` — copies the Tesseract worker/cores into `public/tesseract/`, then starts the dev server
- `npm run check` — i18n checks: same keys and placeholders in both languages, no Latin letters in Hindi, no hard-coded text in `.jsx`
- `npm test` — Vitest unit tests (`src/**/*.test.js`): `ocrQuality` word rules and thresholds, `textLang`. Add tests with any change to these rules
- `npm run build` — runs `check`, then the production build (generates service worker). Vercel runs this too, so a failing check blocks the deploy
- `npm run preview` — serve the build

## Layout
- `src/modes/` — one component per mode
- `src/components/` — shared UI
- `src/i18n/` — `en.js`, `hi.js` (all text, same keys) and `index.jsx` (provider, `useI18n`, `textLang`)
- `src/lib/` — browser API wrappers (`speech.js` synthesis, chunked for long text; `recognition.js` speech-to-text; `ocr.js` Tesseract + photo preprocessing)
- `.github/workflows/tests.yml` — CI: `npm ci`, `npm run check`, `npm test` on every push and PR
- `scripts/check-i18n.mjs` — the i18n checks; `scripts/copy-tesseract.mjs` — copies OCR worker/cores into `public/`
- `public/tesseract/lang/` — committed OCR language models (see `SOURCE.md` there)
- `public/` — icons (`icon.svg`, `icon-192.png`, `icon-512.png`)
