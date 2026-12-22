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
  for (const tag of VOICE_LANGS[langKey].fallbacks) {
    const v = voices.find((x) => x.lang.replace('_', '-').toLowerCase().startsWith(tag.toLowerCase()))
    if (v) return v
  }
  return null
}

export function speak(text, langKey, voices, { onStart, onEnd } = {}) {
  if (!isSpeechSupported() || !text.trim()) return
  speechSynthesis.cancel() // stop anything still speaking
  const u = new SpeechSynthesisUtterance(text)
  u.lang = VOICE_LANGS[langKey].code // still set lang so the OS can pick a voice if we found none
  const voice = pickVoice(voices, langKey)
  if (voice) u.voice = voice
  u.rate = 0.95
  u.onstart = onStart
  u.onend = onEnd
  u.onerror = onEnd
  speechSynthesis.speak(u)
}

export const stopSpeaking = () => isSpeechSupported() && speechSynthesis.cancel()
