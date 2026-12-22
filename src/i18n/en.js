// English UI text. Every key here must also exist in hi.js (checked in dev by i18n/index.jsx).
export default {
  languageName: 'English', // shown on the language switch, always in its own language
  languageChanged: 'English selected',
  languageSwitchLabel: 'Language',

  appName: 'Saathi',
  tagline: 'Your accessibility companion',

  // Mode tabs under the header. {mode} is filled in with the tab name.
  modes: {
    label: 'Modes',
    talk: 'Talk',
    listen: 'Listen',
    read: 'Read',
    selected: '{mode} selected',
  },

  talk: {
    heading: 'Talk',
    inputLabel: 'Type what you want to say',
    placeholder: 'Type here…',
    speak: 'Speak',
    stop: 'Stop',
    showBig: 'Show big',
    clear: 'Clear',
    phrasesHeading: 'Quick phrases',
    speaking: 'Speaking',
    cleared: 'Text cleared',
    emptyText: 'Type something first.',
    noSpeech: 'This browser cannot speak text aloud.',
    // Shown in the UI language, one per missing voice (switch language or typed text's language)
    noVoice: {
      en: 'No English voice found on this phone. Open phone Settings, search for Text-to-speech, and install English voice data.',
      hi: 'No Hindi voice found on this phone. Open phone Settings, search for Text-to-speech, and install Hindi voice data.',
    },
  },

  // Listen mode: live captions. {start} is filled in with the Start listening button's label.
  listen: {
    heading: 'Listen',
    start: 'Start listening',
    stop: 'Stop listening',
    clear: 'Clear',
    copy: 'Copy',
    listening: 'Listening…',
    stopped: 'Stopped listening',
    cleared: 'Captions cleared',
    copied: 'Captions copied',
    copyFailed: 'Could not copy',
    captionsLabel: 'Captions',
    empty: 'Tap “{start}”. What people say will appear here.',
    sizeLabel: 'Caption size',
    unsupported: 'Live captions do not work in this browser. Please open Saathi in Google Chrome.',
    micDenied:
      'Microphone access is blocked. In Chrome, tap the lock icon next to the web address, allow Microphone, then tap “{start}” again.',
    noMic: 'No microphone found on this device.',
    network: 'Live captions need the internet. Check that you are online, then tap “{start}” again.',
    langUnsupported: 'This device cannot recognise speech in this language.',
    error: 'Listening stopped because of a problem. Tap “{start}” to try again.',
  },

  // Read mode: photo → text → voice, all on the phone. {percent} and {rate} are numbers.
  read: {
    heading: 'Read',
    takePhoto: 'Take photo',
    gallery: 'Choose from gallery',
    photoAlt: 'The photo being read',
    empty: 'Take a photo of a sign, bill, medicine strip or page. Its text will appear here and be read aloud.',
    preparing: 'Getting ready to read… The first time, this needs the internet.',
    progress: 'Reading… {percent}%',
    progressLabel: 'Reading progress',
    done: 'Finished reading.',
    unclear: 'Could not read clearly. Try a brighter, closer photo, holding the phone steady.',
    lowConfidence: 'Text may be wrong. Try a brighter, closer photo.',
    noText: 'No text found. Try a brighter, closer photo.',
    failed: 'Could not read this photo. Please try again.',
    loadFailed: 'Could not get ready to read. The first time, Read needs the internet to download its reading files (about 7 MB).',
    textLabel: 'Text found in the photo (you can edit it)',
    medicineNote: 'Always check medicine names and doses with a person or pharmacist.',
    readAloud: 'Read aloud',
    stop: 'Stop',
    copy: 'Copy',
    copied: 'Text copied',
    copyFailed: 'Could not copy',
    speedLabel: 'Reading speed',
    speedValue: '{rate} times normal speed',
    autoRead: 'Read aloud automatically',
    on: 'On',
    off: 'Off',
  },

  // Translation (Talk and Read). Needs the internet; uses Saathi's own server. {max} is a number.
  translate: {
    to: { en: 'Translate to English', hi: 'Translate to Hindi' },
    resultLabel: { en: 'English translation', hi: 'Hindi translation' },
    translating: 'Translating…',
    waking: 'Waking up the translation server… (up to 1 minute)',
    done: 'Translation ready',
    speak: 'Speak translation',
    stop: 'Stop',
    offline: 'Translation needs the internet. Everything else in Talk and Read still works without it.',
    tooLong: 'This text is too long to translate. The limit is {max} characters.',
    rateLimited: 'Too many translations in a short time. Please wait a minute and try again.',
    unavailable: 'The translation server is not responding. Please try again later.',
    failed: 'Translation failed. Please try again.',
    machineNote: 'Machine translation can be wrong. Check important details, like medicine doses, with a person.',
  },

  bigView: {
    label: 'Big text view',
    close: 'Close',
  },

  // Quick phrases. A phrase may be { text, say } when it should be spoken differently from how it is shown.
  phrases: {
    hello: 'Hello',
    thanks: 'Thank you',
    yes: 'Yes',
    no: 'No',
    help: 'Please help me',
    cantSpeak: 'I cannot speak. Please read what I type.',
    water: 'I need water',
    toilet: 'Where is the toilet?',
    price: 'How much does this cost?',
    wait: 'Please wait a moment',
    doctor: 'I need a doctor',
    emergency: { text: 'Emergency! Please call 112', say: 'Emergency! Please call 1 1 2' },
  },
}
