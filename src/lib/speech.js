// Thin wrapper around the browser's free, on-device Web Speech synthesis.
// Keys match the app language keys in src/i18n.
export const VOICE_LANGS = {
  en: { code: 'en-IN', fallbacks: ['en-IN', 'en-GB', 'en-US', 'en'] },
  hi: { code: 'hi-IN', fallbacks: ['hi-IN', 'hi'] },
}

export const isSpeechSupported = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window

// Voices load asynchronously on Chrome/Android, so wait for them.
export function loadVoices() {
  return new Promise((resolve) => {
    if (!isSpeechSupported()) return resolve([])
    const voices = speechSynthesis.getVoices()
    if (voices.length) return resolve(voices)
    const done = () => resolve(speechSynthesis.getVoices())
    speechSynthesis.addEventListener('voiceschanged', done, { once: true })
    setTimeout(done, 1500) // some browsers never fire the event
  })
}

export function pickVoice(voices, langKey) {
  // Prefer voices installed on the device (localService): online voices, such as desktop Chrome's
  // "Google …" ones, send the text to a server. Use an online voice only if no local one exists.
  const ordered = [...voices.filter((v) => v.localService), ...voices.filter((v) => !v.localService)]
  for (const tag of VOICE_LANGS[langKey].fallbacks) {
    const v = ordered.find((x) => x.lang.replace('_', '-').toLowerCase().startsWith(tag.toLowerCase()))
    if (v) return v
  }
  return null
}

// Chrome cuts off long utterances, so speak sentence by sentence (and line by line, for OCR text).
function chunks(text, max = 180) {
  return text
    .split(/\n+|(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap((s) => {
      if (s.length <= max) return [s]
      const out = []
      let cur = ''
      for (const word of s.split(/\s+/)) {
        if (cur && (cur + ' ' + word).length > max) { out.push(cur); cur = word } else cur = cur ? `${cur} ${word}` : word
      }
      return cur ? [...out, cur] : out
    })
}

// rate: 1 = normal. cancel: false queues after whatever is already speaking.
export function speak(text, langKey, voices, { onStart, onEnd, rate = 0.95, cancel = true } = {}) {
  if (!isSpeechSupported() || !text.trim()) return
  if (cancel) speechSynthesis.cancel() // stop anything still speaking
  const parts = chunks(text)
  const voice = pickVoice(voices, langKey)
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part)
    u.lang = VOICE_LANGS[langKey].code // still set lang so the OS can pick a voice if we found none
    if (voice) u.voice = voice
    u.rate = rate
    if (i === 0) u.onstart = onStart
    if (i === parts.length - 1) u.onend = onEnd
    u.onerror = onEnd // includes being stopped
    speechSynthesis.speak(u)
  })
}

export const stopSpeaking = () => isSpeechSupported() && speechSynthesis.cancel()
