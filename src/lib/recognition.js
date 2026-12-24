// Wrapper around the browser's free Web Speech recognition (Chrome sends audio to its own speech service).
import { VOICE_LANGS } from './speech'

const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)

export const isRecognitionSupported = () => Boolean(SR)

// Error codes that mean "stop trying", mapped to the i18n key under t.listen.
// 'no-speech' and 'aborted' are normal (silence, our own stop) and are not here.
export const FATAL_ERRORS = {
  'not-allowed': 'micDenied',
  'service-not-allowed': 'micDenied',
  'audio-capture': 'noMic',
  network: 'network',
  'language-not-supported': 'langUnsupported',
}

// One recognition session. Chrome ends sessions after silence; the caller restarts.
// onResults(finals, interim) gets every final line of this session so far, plus the text still being spoken.
// continuous: false listens for one utterance and ends at the first pause (Conversation's "Tap to speak").
export function startSession(langKey, { onResults, onError, onEnd, continuous = true }) {
  const rec = new SR()
  rec.lang = VOICE_LANGS[langKey].code
  rec.continuous = continuous
  rec.interimResults = true
  rec.maxAlternatives = 1

  rec.onresult = (e) => {
    const finals = []
    let interim = ''
    for (const r of e.results) {
      const text = r[0].transcript.trim()
      if (!text) continue
      if (r.isFinal) {
        // Android Chrome sometimes repeats the earlier text inside each new final result: keep only the longest.
        if (finals.length && text.startsWith(finals[finals.length - 1])) finals[finals.length - 1] = text
        else finals.push(text)
      } else interim += (interim ? ' ' : '') + text
    }
    onResults(finals, interim)
  }
  rec.onerror = (e) => onError(e.error)
  rec.onend = onEnd
  rec.start()
  return rec
}
