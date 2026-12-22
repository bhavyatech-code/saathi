# Saathi · साथी

A free, bilingual (Hindi + English) accessibility app that helps blind, deaf and mute people in India communicate.

## Live demo

**https://saathi-nine-sigma.vercel.app**: open it in Chrome on Android and choose **Install app** to add it to your home screen. It works offline after the first visit.

<img src="docs/qr.png" alt="QR code that opens https://saathi-nine-sigma.vercel.app" width="200">

Scan with your phone camera to open the app.

## Features so far: Talk mode

<!-- Screenshot placeholder: add docs/screenshots/talk-hi.png and docs/screenshots/talk-en.png, then replace this comment with:
<img src="docs/screenshots/talk-hi.png" alt="Talk mode in Hindi" width="300"> <img src="docs/screenshots/talk-en.png" alt="Talk mode in English" width="300">
-->
_Screenshot coming soon._

- **Type and speak:** type a message and the phone says it aloud, in a Hindi (hi-IN) or English (en-IN) voice matching the script you typed.
- **12 quick phrases:** one tap says common needs like "Please help me", "I need water" or "Emergency! Please call 112".
- **Show big:** shows your message full-screen in huge yellow-on-black letters, for someone across a counter to read.
- **One language switch:** "English | हिन्दी" changes the whole app, the phrases and the voice. It starts in Hindi if your phone is in Hindi and remembers your choice.
- **Missing-voice help:** if the phone has no Hindi or English voice installed, the app tells you how to add one.
- **Installable and offline:** a PWA that works without internet once it's opened, with no account and no tracking.

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS v4
- **PWA:** vite-plugin-pwa (service worker and manifest)
- **Speech:** Web Speech API (built into the browser, runs on the phone)
- **Font:** Noto Sans Devanagari (bundled, so Hindi works offline)
- **Hosting:** Vercel
- **Planned:** Tesseract.js (OCR); a FastAPI backend with faster-whisper (speech-to-text) and IndicTrans2 (Indian-language translation)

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

To try it on your phone over Wi-Fi, run `npm run dev -- --host` and open the network address it prints.

## Roadmap

- **Listen:** live captions of nearby speech for deaf users.
- **Read:** point the camera at text (signs, bills, medicine labels) and hear it read aloud.
- **Translation:** translate between Hindi, English and other Indian languages.
- **Video subtitles:** generate Hindi or English subtitles for videos.
- **Conversation mode:** a split screen where a deaf or mute user types and a hearing person speaks, each seeing the other's words.
