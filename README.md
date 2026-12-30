# Awaaz · आवाज़

[![tests](https://github.com/bhavyatech-code/saathi/actions/workflows/tests.yml/badge.svg)](https://github.com/bhavyatech-code/saathi/actions/workflows/tests.yml)

_Formerly called Saathi; the GitHub repo and web address keep the old name._

A free, bilingual (Hindi + English) accessibility app that helps blind, deaf and mute people in India communicate.

## Live demo

**https://saathi-nine-sigma.vercel.app**: open it in Chrome on Android and choose **Install app** to add it to your home screen. Talk works offline after the first visit, and Read, Video and Sign work offline after their first use. Listen and Conversation's "Tap to speak" need the internet and Google Chrome (see [Listen mode: limits](#listen-mode-limits)).

<img src="docs/qr.png" alt="QR code that opens https://saathi-nine-sigma.vercel.app" width="200">

Scan with your phone camera to open the app.

## Features so far

Six modes, switched with the **Talk | Listen | Read | Video | Conversation | Sign** tabs under the header. The app remembers the last one used.

<!-- Screenshot placeholder: add docs/screenshots/talk-hi.png and docs/screenshots/listen-hi.png, then replace this comment with:
<img src="docs/screenshots/talk-hi.png" alt="Talk mode in Hindi" width="300"> <img src="docs/screenshots/listen-hi.png" alt="Listen mode showing live Hindi captions" width="300">
-->
_Screenshots coming soon._

### Talk: for people who cannot speak

- **Type and speak:** type a message and the phone says it aloud, in a Hindi (hi-IN) or English (en-IN) voice matching the script you typed.
- **12 quick phrases:** one tap says common needs like "Please help me", "I need water" or "Emergency! Please call 112".
- **Show big:** shows your message full-screen in huge yellow-on-black letters, for someone across a counter to read.
- **Missing-voice help:** if the phone has no Hindi or English voice installed, the app tells you how to add one.
- **Voice check (hidden):** long-press the **Talk** heading to see every voice the browser reports, which one Awaaz uses for Hindi and English, and a test button for each. Useful when one language is silent.

### Listen: live captions for deaf and hard-of-hearing people

- **Live captions:** what people nearby say appears as very large text as they speak, in Hindi or English (following the language switch).
- **Easy to follow:** finished lines are bright white, the line still being spoken is dimmed and in italics, and the view scrolls to the newest line.
- **Keeps listening:** Chrome stops listening after a silence, so Awaaz restarts it on its own until you press Stop. The screen stays on while it listens.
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
- **Works offline after first use:** the reading engine and the Hindi and English models (about 7 MB) download from Awaaz's own site the first time Read opens, then stay on the phone.

### Video: subtitles for deaf and hard-of-hearing people

- **Subtitles for any video or audio file:** choose a file and tap "Make subtitles". Speech recognition (OpenAI's Whisper, via Transformers.js) runs **on the device**, and the video never leaves it.
- **Two speech models:** **Fast** (about 77 MB, English only) and **Accurate** (about 299 MB, slower, needed for Hindi). Each downloads once from Hugging Face, then Video works without the internet.
- **Language from the switch:** subtitles are made in Hindi or English, following the language switch at the top. Hindi always uses Accurate.
- **Big subtitles on the video:** white bold text on a black box over the playing video, with a size slider (20 to 64px) and a full-screen button.
- **Fix and jump:** every line is listed with its time. Tap the time to play from there, or tap the text to correct it.
- **Save them:** "Copy subtitles (.srt)" and "Download .srt file" give a standard subtitle file (for example `clip.hi.srt`) that video players and YouTube accept.
- **Translate subtitles:** "Translate subtitles to English / Hindi" uses the same translation as Talk and Read (all lines in as few requests as possible), with a switch between the original and the translation.
- **Progress and honesty:** shows the download, then "Writing subtitles: part 2 of 5", with Cancel. A note says the subtitles are made by a computer and can have mistakes. On phones it says that long videos are slow and clips under 5 minutes work best.

#### Video mode: limits

- **Hindi needs the bigger model.** Whisper's small "Fast" model writes spoken Hindi in Urdu script, or switches to English, so Hindi always uses Accurate. Awaaz also stops Whisper from switching to Urdu script mid-way.
- **It makes mistakes,** especially with Hindi, noise, music or several people talking. In our test with a computer voice reading Hindi, sentence timing was right but some words were misheard (for example "बुखार" as "भुध्हार"). Check important lines before sharing.
- **Speed depends on the device.** On a MacBook Air (M4), Accurate took about 5 seconds for a 15-second Hindi clip using the graphics chip (WebGPU), or 10 seconds without it. Phones are several times slower, so keep clips under 5 minutes.
- **The first use downloads the model** (77 or 299 MB): use Wi-Fi. The browser may delete it if the phone runs low on storage; it then downloads again.
- **File types:** anything the browser can play, usually MP4, WebM, MP3, M4A and WAV.

### Conversation: one phone between two people

- **Split screen:** the top half is for the other person and the bottom half is the user's, both the same way up, so two people can read one phone side by side.
- **The hearing person taps "Tap to speak"** and talks. Their words appear as big yellow captions on the user's half, with live text while they speak. The microphone listens for one sentence per tap, then turns off.
- **The user types or taps a quick phrase.** It is spoken aloud and shown big on the other person's half.
- **Each side has its own language.** The user's side follows the language switch at the top; the other person picks English or हिन्दी on their half, and their half's buttons and messages use that language.
- **Translate messages:** when the two languages differ, each message can be translated automatically (on by default), with the original shown smaller underneath. Quick phrases use Awaaz's own translations, so they work offline and without a server; other messages need the translation server, and say "Not translated" without it.
- **History, Copy and Clear:** both halves show the whole conversation, newest at the bottom, with the newest message from the other person shown biggest. Copy gives the conversation as text with times; Clear wipes it.
- **TalkBack:** each half is labelled, and new messages from the other person are announced in their language.
- **Privacy:** the microphone turns off when you leave the tab. Like Listen, "Tap to speak" uses Chrome's speech service, so that speech is sent to Google.

### Sign: see words in Indian Sign Language

For hearing people who don't know sign language, and for anyone learning it.

- **Type or speak a sentence** in Hindi or English and tap **Show signs**. Each word that has a sign plays as a short video of a Deaf signer, big, with the word underneath, one after another.
- **Words without a sign** are shown as text, marked "no sign". The screen says how many of your words have a sign.
- **Controls:** Play all, Pause, Previous, Next, Replay and Slow (half speed). A single sign repeats until you move on.
- **All signs:** a list of every sign by group (greetings, family, places, time, colours and more). Tap one to see it.
- **261 everyday signs** from the INCLUDE dataset, performed by Deaf students of St. Louis School for the Deaf, Chennai (AI4Bharat, IIT Madras; CC BY 4.0). Details in `public/signs/SOURCE.md`.
- **Offline after first use:** each clip (about 50 KB; 13 MB for all 261) is saved the first time it's shown.

**Limits, said plainly:**

- **Word by word, not a translation.** Indian Sign Language has its own word order and grammar, and signers also use facial expression. Awaaz shows single-word signs in your sentence's order.
- **Small vocabulary and no finger-spelling.** There are 261 signs and no alphabet, so names and other words without a sign can't be signed. Food and drink, numbers and many verbs are missing.
- **Words with two meanings are skipped** when they need different signs (for example "कल", which means both yesterday and tomorrow, or "fall"), so a wrong sign is never shown.
- **The Hindi words are Awaaz's own.** INCLUDE labels its signs in English; the Hindi words that point to them were written for Awaaz.

### Translate: Hindi ↔ English (in Talk, Read, Video and Conversation)

- **One button, either direction:** under the text in Talk and Read, "Translate to English" appears for Hindi text and "Translate to Hindi" for English text.
- **Subtitles too:** in Video, all subtitle lines can be translated at once.
- **Speak the translation:** in Talk, type in one language and speak the translation in the other, with the matching voice.
- **Awaaz's own server:** translation of other text uses AI4Bharat's open IndicTrans2 models on a self-hosted Awaaz server, and needs the internet. If the server has been asleep, the app says "Waking up the translation server… (up to 1 minute)".
- **On the live app, quick phrases only for now:** there is no always-on server yet (see [Deploy the translation server](#deploy-the-translation-server)), so the live app shows Translate only for quick phrases. The full translation runs from a local build for demos.
- **Quick phrases translate instantly, even offline:** if the text is exactly one of the 12 quick phrases, Awaaz uses its own human-checked translation and doesn't contact the server.
- **Optional:** Talk, Listen, Read and Video work exactly the same without it. If no server is set up, Translate only appears for quick phrases.

### Everywhere

- **One language switch:** "English | हिन्दी" changes the whole app, the phrases, the voice and the caption language. It starts in Hindi if your phone is in Hindi and remembers your choice.
- **Installable:** a PWA you can add to your home screen, with no account. Talk stays fully offline once installed, and Read and Video after their first use; Listen needs the internet (see above).

## Privacy

**Stays on your phone**
- Everything you type in Talk, Conversation and Sign. It is never sent anywhere (unless you translate it, see below). Conversation messages are kept only on screen and are gone when you clear them or close the app.
- **Photos in Read mode never leave your phone.** Text recognition (OCR) runs on the phone itself. Awaaz does not upload or save your photos, and the photo and its text are gone when you close the app (unless you copy the text).
- Talk's spoken voice: Awaaz uses a voice installed on your phone. It falls back to an online voice only if no installed voice exists for that language (this can happen in desktop Chrome, and on some Android phones for Hindi). If the browser reports no matching voice at all, Awaaz asks the phone to speak in Hindi or English and the phone picks its own voice.
- Your settings (language, last mode, caption size, reading speed, auto-read), saved in the browser's local storage.
- Read mode's engine and language files, stored in the browser's cache after the first download so Read works offline.
- **Videos in Video mode never leave your device.** Their sound is turned into subtitles on the device itself. Awaaz does not upload or save your videos or their subtitles; they are gone when you close the app (unless you copy or download the subtitles).
- Video mode's speech model, stored in the browser's cache after it is downloaded once (see below) so Video works offline.
- Captions are kept only on screen while the app is open; Awaaz does not save them. Copy puts them on your clipboard only when you tap it.

**Leaves your phone**
- **Text you choose to translate:** only when you tap a Translate button, that text (nothing else) is sent to Awaaz's own translation server. The live app has no server set up yet, so today nothing is sent: only quick phrases are translated, on the phone. It is translated in memory and **never stored or logged**. Not even the request lines are logged. Photos are never sent, only the text you translate.
- **Listen mode audio:** while Listen is on (the red "Stop listening" button is showing), Chrome sends your microphone audio to Google's speech service and gets text back. This is covered by Google's privacy policy, not Awaaz's. Listening stops when you press Stop or switch to another tab. Conversation's "Tap to speak" and Sign's Speak button work the same way, for one sentence per tap.
- **Video mode's speech model (downloaded once):** the first time you make subtitles with a model, the browser downloads it (77 or 299 MB) from Hugging Face's public servers (huggingface.co and its download network). Like any download, Hugging Face sees standard request details such as your IP address. **Nothing about your video is sent**: not the file, its sound, its name or its subtitles.
- **Loading the app:** the app (and, once, Read mode's reading files) is hosted on Vercel, which, like any web host, sees standard request details (such as IP address) when the app's files are downloaded. After the first visit the installed app loads from your phone.

**Awaaz itself has** no accounts, no analytics, no ads and no cookies. Its only server is the translation server, which keeps nothing. All fonts and icons are bundled, so apart from the one-time model download for Video mode, the app makes no third-party requests.

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS v4
- **PWA:** vite-plugin-pwa (service worker and manifest)
- **Speech:** Web Speech API: speech synthesis for Talk (on-device voices) and speech recognition for Listen (Chrome's built-in service on Google's servers, free, needs internet)
- **OCR:** Tesseract.js 7 with the "fast" English and Hindi models from [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast), all self-hosted. They're loaded only when Read opens and cached by the service worker at runtime.
- **Video subtitles:** [Transformers.js](https://github.com/huggingface/transformers.js) 4 running OpenAI Whisper in a Web Worker, on WebGPU when available, else WebAssembly. Models: `onnx-community/whisper-base` (8-bit) and `onnx-community/whisper-small` (4-bit), revisions pinned, downloaded once from Hugging Face's CDN and cached by Transformers.js. The ONNX runtime is served from Awaaz's own site, not a CDN. The app sends cross-origin isolation headers (`vercel.json`) so WebAssembly can use several CPU cores (about 3× faster)
- **Sign clips:** 261 single-word ISL signs from [INCLUDE](https://zenodo.org/records/4010759) (CC BY 4.0), trimmed, cropped and shrunk with ffmpeg, served from Awaaz's own site and cached by the service worker on first use
- **Font:** Noto Sans Devanagari (bundled, so Hindi works offline)
- **Translation:** [IndicTrans2](https://github.com/AI4Bharat/IndicTrans2) distilled 200M models (MIT) with IndicTransToolkit, served by a FastAPI app (`server/`), CPU only. It runs locally for demos (`server/run-local.sh` + Cloudflare Tunnel), and the Dockerfile is ready for a Hugging Face Space or a VM
- **Hosting:** Vercel (app). The translation server is self-hosted (see below)
- **Tests:** Vitest (app) and pytest (server, with a fake model), run by GitHub Actions on every push
- **Planned:** on-device Whisper for Listen too, so live captions don't depend on Google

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

Translation is optional. Without a server, the app works fully and shows Translate only for quick phrases, which use the human translations in the app. **That is how the live app runs today:** `VITE_TRANSLATE_URL` is not set on Vercel.

**Where to host it.** The server needs about 2–3 GB of RAM for the two models. Free Hugging Face **Docker** Spaces now need a paid PRO plan, so for now it runs on a computer for demos. Options:

| Option | Cost | Notes |
| --- | --- | --- |
| This computer + Cloudflare Tunnel | Free | For demos. Works only while the computer is on. Steps below. |
| Hugging Face PRO + Docker Space | $9/month | Uses the `Dockerfile` in `server/` as is, with models baked in at build time. |
| Oracle Cloud Always Free VM (Ampere, 2 OCPU / 12 GB) | Free | Always on. Run the same Docker image, or `server/run-local.sh`, behind a tunnel or HTTPS proxy. |

### Run it on this computer

1. **Accept the model terms.** Log in to Hugging Face, open [indictrans2-en-indic-dist-200M](https://huggingface.co/ai4bharat/indictrans2-en-indic-dist-200M) and [indictrans2-indic-en-dist-200M](https://huggingface.co/ai4bharat/indictrans2-indic-en-dist-200M), and accept the terms on each. Access is granted automatically.
2. **Log in once** from your own terminal: `hf auth login` with a **Read** token (Settings → Access Tokens). Needs `brew install uv` too.
3. **Start the server:**
   ```bash
   server/run-local.sh          # http://localhost:8000, Ctrl+C to stop
   ```
   The first run sets up Python 3.11 in `server/.venv` and downloads the models (about 2 GB). Later runs start offline in a few seconds. It listens on 127.0.0.1 only, and never logs the text it translates.
4. **Point a local build of the app at it** (Vite reads the variable at build time):
   ```bash
   VITE_TRANSLATE_URL=http://localhost:8000 npm run dev                                # development
   VITE_TRANSLATE_URL=http://localhost:8000 npm run build && npm run preview          # production build, http://localhost:4173
   ```
   The server already allows any `http://localhost` origin, so Translate works for all text. Run `npm run build` again without the variable before you deploy anything.

### Share it for a demo with a Cloudflare Tunnel (free)

A quick tunnel gives the server a temporary public `https://….trycloudflare.com` address, with no account and no open ports:

```bash
brew install cloudflared
server/run-local.sh                                   # terminal 1
cloudflared tunnel --url http://localhost:8000        # terminal 2: prints https://<random-words>.trycloudflare.com
curl https://<random-words>.trycloudflare.com/health  # {"status":"ok","models_loaded":true}
VITE_TRANSLATE_URL=https://<random-words>.trycloudflare.com npm run build && npm run preview
```

- **The address changes** every time `cloudflared` starts, so rebuild the app with the new one.
- **A new address can take a minute or two to start working.** Quick tunnels have no uptime guarantee: if it still says "Could not resolve host" or Cloudflare error 1016 after a few minutes, stop `cloudflared` and start it again. For a fixed address that's always the same, make a free Cloudflare account and a [named tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/get-started/) on a domain you own.
- **Rate limit:** `run-local.sh` sets `CLIENT_IP_HEADER=cf-connecting-ip`, so the 20-per-minute limit applies to each visitor, not to the tunnel as a whole.
- **Who can use it:** the server accepts calls from pages on `localhost` and the Vercel app's address. Anyone with the tunnel address can call the API directly, so stop the tunnel (Ctrl+C) after the demo.
- **Don't set `VITE_TRANSLATE_URL` on Vercel** for a tunnel. The live app would show Translate for all text, and it would fail whenever this computer is off.

### Hugging Face Space (PRO) or a VM

The `server/Dockerfile` builds a self-contained image (port 7860, models baked in from the `HF_TOKEN` build secret). On a Space: create it with SDK **Docker**, add `HF_TOKEN` (a Read token) under Settings → Variables and secrets, then upload `server/` with `hf upload <user>/saathi-translate server . --repo-type=space --exclude ".venv*/*" "tests/*" "__pycache__/*" ".pytest_cache/*"`. When `/health` returns `models_loaded: true`, set `VITE_TRANSLATE_URL` on Vercel and redeploy. The app shows a "waking up" message if the server is asleep.

## Roadmap

- [x] **Listen:** live captions of nearby speech for deaf users. _Done in v0.1._
- [x] **Read:** point the camera at text (signs, bills, medicine labels) and hear it read aloud. _Done._
- [x] **Translation:** Hindi ↔ English with IndicTrans2. _Done; more Indian languages later._
- [x] **Video subtitles:** Hindi or English subtitles for videos, made on the device. _Done._
- [x] **Conversation mode:** a split screen where a deaf or mute user types and a hearing person speaks, each seeing the other's words. _Done._
- [x] **Sign mode:** type or speak, see the words in Indian Sign Language. _Done, with 261 signs; more signs and finger-spelling need an openly licensed source._
