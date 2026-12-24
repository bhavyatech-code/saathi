// Thin wrapper around the browser's free, on-device Web Speech synthesis.
// Keys match the app language keys in src/i18n.
//
// Android Chrome needs extra care (Hindi was silent on some phones while English worked):
// - voices load late, sometimes seconds after the page, so speak() reads the live list each time and
//   waits once for `voiceschanged` if it is still empty;
// - voice tags vary ("hi-IN", "hi_IN", "hi", any case), so matching is loose;
// - a chosen voice can fail silently, so if speech hasn't started after a moment, speak() retries once
//   with no voice set and lang = "hi-IN", which lets Android pick its own default Hindi voice.
export const VOICE_LANGS = {
  en: { code: 'en-IN', fallbacks: ['en-IN', 'en-GB', 'en-US', 'en'] },
  hi: { code: 'hi-IN', fallbacks: ['hi-IN', 'hi'] },
}

export const START_TIMEOUT_MS = 2500 // no onstart by then: retry once without a voice
const VOICES_WAIT_MS = 1500

export const isSpeechSupported = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window

/** "hi_IN", "HI-in", " hi " → "hi-in", "hi" */
export const normaliseLang = (tag) => String(tag ?? '').trim().replace(/_/g, '-').toLowerCase()

/** Does a voice's language fit a wanted tag? "hi" fits every Hindi voice; "hi-IN" fits Indian Hindi only. */
export function langMatches(voiceLang, wanted) {
  const v = normaliseLang(voiceLang)
  const w = normaliseLang(wanted)
  return Boolean(w) && (v === w || v.startsWith(`${w}-`)) // "hi" matches "hi-in", but not "hil"
}

/**
 * The best voice for a language, or null. Tries each tag in VOICE_LANGS order (en-IN before en-GB …).
 * Among matches it prefers a voice installed on the device (localService: online voices send the text to
 * a server), then the browser's default, but uses an online voice when that's the only match.
 */
export function pickVoice(voices, langKey) {
  const list = voices ?? []
  for (const tag of VOICE_LANGS[langKey].fallbacks) {
    const matching = list.filter((v) => langMatches(v.lang, tag))
    if (matching.length) return matching.find((v) => v.localService) ?? matching.find((v) => v.default) ?? matching[0]
  }
  return null
}

/** The voices the browser reports right now (fresh objects: Android can make old ones stale). */
export const liveVoices = () => (isSpeechSupported() ? speechSynthesis.getVoices() ?? [] : [])

/** Calls cb(voices) whenever the browser's voice list changes. Returns an unsubscribe function. */
export function watchVoices(cb) {
  if (!isSpeechSupported()) return () => {}
  const handler = () => cb(liveVoices())
  speechSynthesis.addEventListener('voiceschanged', handler)
  return () => speechSynthesis.removeEventListener('voiceschanged', handler)
}

/** Resolves on the next voiceschanged event, or after `ms`. */
function nextVoicesChange(ms) {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer)
      speechSynthesis.removeEventListener('voiceschanged', done)
      resolve()
    }
    const timer = setTimeout(done, ms)
    speechSynthesis.addEventListener('voiceschanged', done)
  })
}

/** Voices load asynchronously on Chrome/Android: wait for them, and if none came, wait once more. */
export async function loadVoices({ wait = VOICES_WAIT_MS } = {}) {
  if (!isSpeechSupported()) return []
  for (let attempt = 0; attempt < 3; attempt++) {
    const voices = liveVoices()
    if (voices.length || attempt === 2) return voices
    await nextVoicesChange(wait) // first wait, then one retry
  }
  return []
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

let run = 0 // each speak() / stopSpeaking() starts a new run; older runs stop acting

// rate: 1 = normal. cancel: false queues after whatever is already speaking.
// `voices` is a hint (what the caller loaded); the live list is used when the browser has one.
export function speak(text, langKey, voices, { onStart, onEnd, rate = 0.95, cancel = true } = {}) {
  if (!isSpeechSupported() || !text.trim()) return
  if (cancel) speechSynthesis.cancel() // stop anything still speaking
  const id = cancel ? ++run : run // queued speech belongs to the current run, so it doesn't drop it
  const opts = { onStart, onEnd, rate, queued: !cancel }
  const now = liveVoices().length ? liveVoices() : voices ?? []
  if (now.length) return speakNow(id, text, langKey, now, opts)
  // No voices reported yet (Android loads them late): wait once, then speak with whatever there is.
  nextVoicesChange(VOICES_WAIT_MS).then(() => {
    if (id === run) speakNow(id, text, langKey, liveVoices().length ? liveVoices() : voices ?? [], opts)
  })
}

function speakNow(id, text, langKey, voices, { onStart, onEnd, rate, queued }, retry = false) {
  const voice = retry ? null : pickVoice(voices, langKey)
  const parts = chunks(text)
  let started = false
  let finished = false
  let retried = false
  const finish = () => { if (!finished && !retried) { finished = true; onEnd?.() } }
  const retryWithoutVoice = () => {
    if (retry || retried || started || id !== run) return
    retried = true
    speechSynthesis.cancel()
    speakNow(id, text, langKey, voices, { onStart, onEnd, rate, queued }, true)
  }

  speechSynthesis.resume?.() // Chrome on Android can be left paused, which makes everything silent
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part)
    u.lang = VOICE_LANGS[langKey].code // always set, so the OS can choose a voice if we didn't
    if (voice) {
      try { u.voice = voice } catch { /* a stale or foreign voice object: keep lang only, the OS picks */ }
    }
    u.rate = rate
    u.onstart = () => {
      if (!started) { started = true; onStart?.() }
    }
    if (i === parts.length - 1) u.onend = finish
    u.onerror = (e) => {
      // The chosen voice can't speak: try once more without it. Being stopped just ends.
      if (!started && voice && !['interrupted', 'canceled'].includes(e?.error)) retryWithoutVoice()
      else finish()
    }
    speechSynthesis.speak(u)
  })
  // Silent failure (no start, no error) with a chosen voice: retry once without it. Not for queued
  // speech, which may simply be waiting its turn.
  if (voice && !queued) setTimeout(retryWithoutVoice, START_TIMEOUT_MS)
}

export const stopSpeaking = () => {
  run++
  if (isSpeechSupported()) speechSynthesis.cancel()
}
