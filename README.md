# Saathi · साथी

[![tests](https://github.com/bhavyatech-code/saathi/actions/workflows/tests.yml/badge.svg)](https://github.com/bhavyatech-code/saathi/actions/workflows/tests.yml)

A free, bilingual (Hindi + English) accessibility app that helps blind, deaf and mute people in India communicate.

## Live demo

**https://saathi-nine-sigma.vercel.app**: open it in Chrome on Android and choose **Install app** to add it to your home screen. Talk works offline after the first visit, and Read works offline after its first use. Listen needs the internet and Google Chrome (see [Listen mode: limits](#listen-mode-limits)).

<img src="docs/qr.png" alt="QR code that opens https://saathi-nine-sigma.vercel.app" width="200">

Scan with your phone camera to open the app.

## Features so far

Three modes, switched with the **Talk | Listen | Read** tabs under the header. The app remembers the last one used.

<!-- Screenshot placeholder: add docs/screenshots/talk-hi.png and docs/screenshots/listen-hi.png, then replace this comment with:
<img src="docs/screenshots/talk-hi.png" alt="Talk mode in Hindi" width="300"> <img src="docs/screenshots/listen-hi.png" alt="Listen mode showing live Hindi captions" width="300">
-->
_Screenshots coming soon._

### Talk: for people who cannot speak

- **Type and speak:** type a message and the phone says it aloud, in a Hindi (hi-IN) or English (en-IN) voice matching the script you typed.
- **12 quick phrases:** one tap says common needs like "Please help me", "I need water" or "Emergency! Please call 112".
- **Show big:** shows your message full-screen in huge yellow-on-black letters, for someone across a counter to read.
- **Missing-voice help:** if the phone has no Hindi or English voice installed, the app tells you how to add one.

### Listen: live captions for deaf and hard-of-hearing people

- **Live captions:** what people nearby say appears as very large text as they speak, in Hindi or English (following the language switch).
- **Easy to follow:** finished lines are bright white, the line still being spoken is dimmed and in italics, and the view scrolls to the newest line.
- **Keeps listening:** Chrome stops listening after a silence, so Saathi restarts it on its own until you press Stop. The screen stays on while it listens.
- **Caption size slider:** text from 24px to 96px, remembered for next time.
- **Clear and Copy:** wipe the captions or copy them to paste elsewhere.
- **Clear messages:** explains what to do if the microphone is blocked or the browser can't do speech recognition.

#### Listen mode: limits

- **Needs internet:** Listen uses Chrome's built-in speech recognition, which runs on Google's servers, so your microphone audio is sent to Google while listening. Without internet, Listen shows a message and stops.
- **Chrome only:** works in Google Chrome on Android and desktop. It does not work in Firefox or in most iPhone browsers; there the app says to open it in Chrome.
- A future version will add on-device or self-hosted recognition (faster-whisper) so audio does not have to leave your control.

### Read: photo to voice, for blind and low-vision people

- **Take a photo or pick one:** a big "Take photo" button opens the back camera; "Choose from gallery" uses an existing photo.
- **Reads Hindi and English text on the phone:** signs, bills, medicine strips and pages are read with Tesseract.js. The photo never leaves the phone.
- **Cleans up the photo first:** large photos are scaled down, turned grayscale and given more contrast, which helps with dim or faded text.
- **Reads aloud automatically:** "Read aloud automatically" is on by default, so the text is spoken as soon as it's found, with no button to find. The voice follows the script found (Hindi or English).
- **Progress and honesty:** a progress bar, with "Reading… 40%" announced to TalkBack. If the result looks unreliable it says "Text may be wrong. Try a brighter, closer photo." before reading it. If it is very unreliable, it doesn't show or speak the guess at all and asks for a brighter, closer, steadier photo.
- **Medicine safety note:** "Always check medicine names and doses with a person or pharmacist" is always shown under the text.
- **Large, editable text:** fix a misread word, then Read aloud, Stop or Copy, with a reading-speed slider (0.5× to 2×).
- **Works offline after first use:** the reading engine and the Hindi and English models (about 7 MB) download from Saathi's own site the first time Read opens, then stay on the phone.

### Translate: Hindi ↔ English (in Talk and Read)

- **One button, either direction:** under the text in Talk and Read, "Translate to English" appears for Hindi text and "Translate to Hindi" for English text.
- **Speak the translation:** in Talk, type in one language and speak the translation in the other, with the matching voice.
- **Saathi's own server:** translation uses AI4Bharat's open IndicTrans2 models on Saathi's free Hugging Face server. It needs the internet. If the server has been asleep, the app says "Waking up the translation server… (up to 1 minute)".
- **Quick phrases translate instantly, even offline:** if the text is exactly one of the 12 quick phrases, Saathi uses its own human-checked translation and doesn't contact the server.
- **Optional:** Talk, Read and Listen work exactly the same without it. If no server is set up, Translate only appears for quick phrases.

### Everywhere

- **One language switch:** "English | हिन्दी" changes the whole app, the phrases, the voice and the caption language. It starts in Hindi if your phone is in Hindi and remembers your choice.
- **Installable:** a PWA you can add to your home screen, with no account. Talk stays fully offline once installed and Read after its first use; Listen needs the internet (see above).

## Privacy

**Stays on your phone**
- Everything you type in Talk. It is never sent anywhere.
- **Photos in Read mode never leave your phone.** Text recognition (OCR) runs on the phone itself. Saathi does not upload or save your photos, and the photo and its text are gone when you close the app (unless you copy the text).
- Talk's spoken voice: Saathi uses a voice installed on your phone. It falls back to an online voice only if no installed voice exists for that language (this can happen in desktop Chrome).
- Your settings (language, last mode, caption size, reading speed, auto-read), saved in the browser's local storage.
- Read mode's engine and language files, stored in the browser's cache after the first download so Read works offline.
- Captions are kept only on screen while the app is open; Saathi does not save them. Copy puts them on your clipboard only when you tap it.

**Leaves your phone**
- **Text you choose to translate:** only when you tap a Translate button, that text (nothing else) is sent to Saathi's own translation server on Hugging Face. It is translated in memory and **never stored or logged**. Not even the request lines are logged. Photos are never sent, only the text you translate.
- **Listen mode audio:** while Listen is on (the red "Stop listening" button is showing), Chrome sends your microphone audio to Google's speech service and gets text back. This is covered by Google's privacy policy, not Saathi's. Listening stops when you press Stop or switch to Talk.
- **Loading the app:** the app (and, once, Read mode's reading files) is hosted on Vercel, which, like any web host, sees standard request details (such as IP address) when the app's files are downloaded. After the first visit the installed app loads from your phone.

**Saathi itself has** no accounts, no analytics, no ads and no cookies. Its only server is the translation server, which keeps nothing. All fonts and icons are bundled, so the app makes no other third-party requests.

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS v4
- **PWA:** vite-plugin-pwa (service worker and manifest)
- **Speech:** Web Speech API: speech synthesis for Talk (on-device voices) and speech recognition for Listen (Chrome's built-in service on Google's servers, free, needs internet)
- **OCR:** Tesseract.js 7 with the "fast" English and Hindi models from [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast), all self-hosted. They're loaded only when Read opens and cached by the service worker at runtime.
- **Font:** Noto Sans Devanagari (bundled, so Hindi works offline)
- **Translation:** [IndicTrans2](https://github.com/AI4Bharat/IndicTrans2) distilled 200M models (MIT) with IndicTransToolkit, served by a FastAPI app (`server/`) on a free Hugging Face Docker Space, CPU only
- **Hosting:** Vercel (app), Hugging Face Spaces (translation server)
- **Tests:** Vitest (app) and pytest (server, with a fake model), run by GitHub Actions on every push
- **Planned:** faster-whisper on the server for speech-to-text that doesn't depend on Google

## Accessibility rules

Every screen follows these rules:

1. **Large, high-contrast UI:** white or yellow text on black, base text size of at least 20px, and meaning is never shown by colour alone.
2. **Big touch targets:** every button is at least 48 × 48px, with space between buttons.
3. **Works with TalkBack:** every control has a spoken label, toggles report whether they're on, status changes are announced, decorative icons are hidden, and the focus ring is always visible.
4. **Fully bilingual:** all text exists in Hindi and English. Hindi uses only Devanagari script so TalkBack's Hindi voice reads it correctly, and wording is gender-neutral where the speaker's gender is unknown. Every element is tagged with its language so screen readers pick the right voice.
5. **No paid APIs:** only free, open-source or built-in browser features, so the app stays free for everyone.

## Run locally

```bash
git clone https://github.com/bhavyatech-code/saathi.git && cd saathi
npm install
npm run dev
```

Run `npm test` for the unit tests and `npm run check` for the Hindi/English text checks. GitHub Actions runs both on every push.

To try it on your phone over Wi-Fi, run `npm run dev -- --host` and open the network address it prints.

## Deploy the translation server

Translation is optional. Without it, the app works and simply hides the Translate button.

1. **Accept the model terms.** Log in to Hugging Face, open [indictrans2-en-indic-dist-200M](https://huggingface.co/ai4bharat/indictrans2-en-indic-dist-200M) and [indictrans2-indic-en-dist-200M](https://huggingface.co/ai4bharat/indictrans2-indic-en-dist-200M), and accept the terms on each. Access is granted automatically.
2. **Make a token.** Go to Settings → Access Tokens → Create new token, type **Read**.
3. **Create the Space.** Go to huggingface.co/new-space with name `saathi-translate`, SDK **Docker**, template **Blank**, hardware **CPU basic (free)**, visibility **Public**. The API keeps nothing, and a public Space is needed for the app to call it without a login.
4. **Add the token as a secret.** In the Space, go to Settings → Variables and secrets → New secret, name `HF_TOKEN`, value: the token from step 2. The Docker build uses it to download the gated models into the image.
5. **Upload the server.** From the repo root:
   ```bash
   pip install -U huggingface_hub          # gives the `hf` command
   hf auth login                            # paste a token with write access
   hf upload <your-username>/saathi-translate server . --repo-type=space \
     --exclude ".venv*/*" "tests/*" "__pycache__/*" ".pytest_cache/*"
   ```
6. **Wait for the build** (about 10 minutes; watch the Space's Logs tab). Then check `https://<your-username>-saathi-translate.hf.space/health`, which should return `{"status":"ok","models_loaded":true}`.
7. **Connect the app.** In Vercel, go to Project → Settings → Environment Variables and add `VITE_TRANSLATE_URL` = `https://<your-username>-saathi-translate.hf.space` (Production). Redeploy, because Vite reads it at build time. The Translate buttons then appear.

A free Space sleeps after a while without requests. The next translation wakes it in under a minute, and the app shows a message while it waits.

## Roadmap

- [x] **Listen:** live captions of nearby speech for deaf users. _Done in v0.1._
- [x] **Read:** point the camera at text (signs, bills, medicine labels) and hear it read aloud. _Done._
- [x] **Translation:** Hindi ↔ English with IndicTrans2. _Done; more Indian languages later._
- [ ] **Video subtitles:** generate Hindi or English subtitles for videos.
- [ ] **Conversation mode:** a split screen where a deaf or mute user types and a hearing person speaks, each seeing the other's words.
