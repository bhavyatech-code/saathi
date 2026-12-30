# Awaaz · आवाज़

Accessibility PWA for blind, deaf and mute users in India.

Formerly called Saathi. Only the display name changed (`appName` in en.js/hi.js, `index.html` title, PWA manifest, README). Keep the old internal names: the repo and Vercel URL, `localStorage` keys `saathi.*` (renaming them would reset users' settings) and the `saathi-ocr` cache. In Hindi sentences call the app "आवाज़ ऐप", since आवाज़ also means "voice".

## Stack
- Frontend: React + Vite + Tailwind CSS (v4, via `@tailwindcss/vite`), installable PWA (`vite-plugin-pwa`)
- On-device: Web Speech API (speech synthesis + recognition), Tesseract.js (OCR), Transformers.js 4 + Whisper (video subtitles)
- Backend (`server/`): FastAPI + IndicTrans2 distilled 200M (en→indic, indic→en; MIT, gated, pinned revisions) + IndicTransToolkit, CPU only. Runs locally for demos (`server/run-local.sh`, port 8000, optional Cloudflare quick tunnel); Docker Spaces need HF PRO, so no hosted server yet and `VITE_TRANSLATE_URL` is **not** set on Vercel (live app translates quick phrases only). Later: faster-whisper (speech-to-text)

## Modes
- **Talk** (built): type text, speak it aloud, 12 quick phrases, "Show big" full-screen text. Hidden **Voice check** (`src/components/VoiceCheck.jsx`): long-press the Talk heading to list the voices the browser reports and which one the app picks per language, with a test button each.
- **Listen** (built): live captions with Web Speech recognition (continuous + interim, auto-restart after Chrome's silence timeout, size slider, Clear/Copy). Needs internet in Chrome.
- **Read** (built): photo → on-device OCR (Tesseract.js, `eng+hin`, LSTM, fast models) → large editable text → speech. Auto-read on by default, speed slider. Quality gate: mean confidence < 30, or `src/lib/ocrQuality.js` judges it gibberish (per-word confidence < 50 ignored; unclear if more than half of all words were ignored or more than half of the rest fail word checks) → hide the guess and say "Could not read clearly"; mean 30–60 → warn, then read. The displayed text always keeps every word (never silently drop words from medicine labels). Medicine safety note always shown.
  - Tesseract is lazy-loaded (`import('tesseract.js')`) when the Read tab first opens. Worker, cores and models are self-hosted under `/tesseract/` and **not precached**: Workbox `globIgnores` + a `CacheFirst` runtime cache (`saathi-ocr`), so the install stays light and Read works offline after first use.
  - `public/tesseract/lang/*.traineddata.gz` (tessdata_fast, gzipped) are committed; `worker.min.js` and `core/` are copied from node_modules by `scripts/copy-tesseract.mjs` (runs before dev and build) and git-ignored.
  - Photos never leave the phone. Don't add any upload or server OCR without updating the README Privacy section.
- **Translate** (built, not a tab): `TranslatePanel` under the text in Talk and Read. Direction follows the text's script. Calls `VITE_TRANSLATE_URL` (`src/lib/translate.js`): shows "waking" after 3 s or on a Space wake-up page, polls `/health`, gives up after 90 s; offline → "needs the internet". Text that exactly matches a quick phrase (`findPhraseTranslation` in `src/i18n/index.jsx`) uses the other language's phrase from en.js/hi.js, with no server call (instant, offline, human-checked, keeps `say`, no machine-translation note). Without the env var the panel only appears for quick phrases. Talk, Read and Listen must never depend on the server.
- Server rules: max 2000 chars (413), per-IP rate limit (429), CORS only for the Vercel app + localhost, models loaded once at startup, **never log user text** (errors by type only, `--no-access-log`), tests use a fake translator (no torch in CI). Privacy section in README must stay accurate.
- **Video** (built, lazy-loaded tab): video/audio file → `decodeAudio` (Web Audio, 16 kHz mono) → Whisper in a Web Worker (`src/lib/whisper.worker.js`, WebGPU if an adapter exists, else WASM) → timed cues → player with big subtitle overlay (size slider, full screen), editable line list (tap time to seek), Copy/Download `.srt`, Translate subtitles (`translateLines`).
  - Models (`src/lib/whisperModels.js`, revisions pinned): Fast = `onnx-community/whisper-base` q8 (77 MB, **English only**); Accurate = `whisper-small` **q4** (299 MB). Hindi always uses Accurate (`modelFor`): base writes Hindi in Urdu script, and small with a q8 encoder dropped half a Hindi clip. For Hindi, Arabic-script tokens are suppressed (`whisperScript.js`).
  - Chunking (`src/lib/subtitles.js`): ≤ 30 s chunks cut at the quietest 0.1 s frame between 20 and 30 s; silent chunks skipped (Whisper invents text for silence); cues offset, sorted, overlaps removed. Unit-tested, as is the `.srt` formatter.
  - Models download once from Hugging Face's CDN (no token) into Transformers.js's own cache (`transformers-cache`); the ONNX runtime `.wasm`/`.mjs` are bundled by Vite via `?url` imports (never the jsDelivr default). Neither is precached by Workbox. The revision is pinned through `env.remotePathTemplate`, **not** `revision`: Transformers.js 4.3 checks tokenizer/processor files at `main` regardless, which breaks offline. Only pass `progress_callback` when the model isn't cached (it triggers metadata requests).
  - Cross-origin isolation (`COOP: same-origin`, `COEP: credentialless`) in `vercel.json` and Vite `server`/`preview` headers enables multi-threaded WASM (~3× faster). Any new cross-origin resource must be fetched with CORS.
  - Videos never leave the device. Don't add any upload without updating the README Privacy section.
- **Conversation** (built): one phone, split screen. Top half (upright, not rotated) for the hearing person, in **their own language** (`saathi.otherLang`, strings from `DICTS[otherLang]`): this is the one deliberate exception to "no per-mode language toggles", the bottom (user's) half follows the header switch. "Tap to speak" = one `startSession(..., { continuous: false })` per tap; the mic is aborted when the tab is left and before speaking a message (so TTS isn't transcribed). The user types or taps a phrase → `speak()` (the translation in the listener's language if there is one). Message logic is pure and tested in `src/lib/conversation.js` (`shownTo`, `speechFor`, `needsTranslation`, reducer, Copy text). Auto-translate (default on, only when the languages differ) uses `translate()`: quick phrases offline, else the server, else "Not translated". New incoming messages are announced with `announce(text, lang)`. Each side's history keeps the newest message from the other person (shown biggest) fully in view.
- **Sign** (built): type or speak (one utterance, header language) → `toSigns()` in `src/lib/signs.js` (longest phrase first, plain English plurals, Hindi nukta/chandrabindu folded) → one ISL clip per matched word, played in order with the word underneath; unmatched words shown as "no sign". 261 clips in `public/signs/<id>.mp4` (INCLUDE, CC BY 4.0, credit in the UI and `public/signs/SOURCE.md`; **keep the credit**). Clips are fetched as blobs and cached by Workbox at runtime (`awaaz-signs`), not precached.
  - **Never show a wrong sign:** words with two meanings that need different signs stay out of the table (listed at the top of `signs.js`, tested). It is word by word, not ISL grammar: the UI says so. Don't invent signs, draw hand shapes or add clips from sources without an open licence. The Hindi words are Awaaz's own; INCLUDE labels are English.
- Planned: on-device Whisper for Listen.
- Adding a mode: add its id to `MODES` in `src/components/ModeTabs.jsx`, a `modes.<id>` label in both i18n files, and a `tabpanel` in `App.jsx`. Modes stay mounted (hidden), so a mode that uses the mic or camera must stop when its `active` prop goes false.

## Rules (must follow for every change)
1. **Large, high-contrast UI.** Black/near-black background, white or yellow text. Base font ≥ 20px. Never convey meaning by colour alone.
2. **Touch targets ≥ 48×48px.** Use the `min-h-12 min-w-12` (48px) utilities or larger, with spacing between targets.
3. **Every control labelled for TalkBack.** Visible text or `aria-label` on every button/input; `aria-pressed` on toggles; status changes announced with `announce()` from `useI18n()` (one shared `aria-live` region). Decorative icons/emoji get `aria-hidden="true"`. Visible focus rings.
4. **No paid APIs.** Only free, open-source or browser-built-in services. Self-hosted models only for the backend (this computer, or later a free VM).
5. **Fully bilingual: Hindi and English.** Every mode must follow this:
   - No UI text in components. Every string (labels, buttons, hints, errors, TalkBack announcements, phrases) lives in `src/i18n/en.js` **and** `src/i18n/hi.js` under the same key; read it with `const { t } = useI18n()`. Dev mode logs an error if the keys differ.
   - One language switch in the header controls UI text, content (phrases) and the voice for app-provided text (`hi-IN` / `en-IN`). No per-mode language toggles (one exception: Conversation's top half, see Modes).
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
- `cd server && .venv-test/bin/python -m pytest` — server tests (see `server/README.md` for setup and deploy)
- `npm test` — Vitest unit tests (`src/**/*.test.js`): `ocrQuality` word rules and thresholds, `textLang`, quick-phrase and subtitle translation, subtitle chunking/timing/`.srt`, Whisper model choice and script guard, conversation messages, sign matching (`signs.js`, including a check that every sign has a clip), `speech.js` voice matching and fallbacks (fake `speechSynthesis`). Add tests with any change to these rules
- `npm run build` — runs `check`, then the production build (generates service worker). Vercel runs this too, so a failing check blocks the deploy
- `npm run preview` — serve the build

## Layout
- `src/modes/` — one component per mode (`ConversationMode.jsx` includes its `History` list)
- `src/components/` — shared UI
- `src/i18n/` — `en.js`, `hi.js` (all text, same keys) and `index.jsx` (provider, `useI18n`, `textLang`)
- `src/lib/` — browser API wrappers (`speech.js` synthesis, chunked for long text; Android-safe: loose tag matching `hi-IN`/`hi_IN`/`hi`, online voices allowed when no local one, reads the live voice list, waits for late `voiceschanged`, and retries once with no voice and `lang` only if the chosen voice errors or never starts; `recognition.js` speech-to-text; `ocr.js` Tesseract + photo preprocessing; `whisper.js` + `whisper.worker.js` video subtitles; `subtitles.js` chunking/cues/`.srt`; `translate.js` server client, `translateLines` for subtitles)
- `.github/workflows/tests.yml` — CI: `npm ci`, `npm run check`, `npm test` on every push and PR
- `scripts/check-i18n.mjs` — the i18n checks; `scripts/copy-tesseract.mjs` — copies OCR worker/cores into `public/`
- `server/` — translation API (FastAPI): `app/main.py` (endpoints, limits, CORS), `app/translator.py` (IndicTrans2), `app/text.py` (sentence split), `app/models.py` (pinned models), `Dockerfile` (HF Space/VM, models baked in at build via `HF_TOKEN` secret), `run-local.sh` (local server with real models)
- `public/tesseract/lang/` — committed OCR language models (see `SOURCE.md` there)
- `vercel.json` — cross-origin isolation headers (see Video)
- `public/` — icons (`icon.svg`, `icon-192.png`, `icon-512.png`)
