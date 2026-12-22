// Client for Saathi's own translation server (server/, IndicTrans2 on a free Hugging Face Space).
// The server URL comes from VITE_TRANSLATE_URL; without it, translation is simply not offered.
// A free Space sleeps when idle and takes up to about a minute to wake, so this client:
//   - reports "waking" if the first answer is slow, or if the Space answers with its own wake-up page,
//   - polls /health until the server is up, then retries.
import { findPhraseTranslation } from '../i18n'

export const TRANSLATE_URL = (import.meta.env.VITE_TRANSLATE_URL || '').replace(/\/$/, '')
export const MAX_TRANSLATE_CHARS = 2000 // same limit as the server

export const isTranslateConfigured = () => Boolean(TRANSLATE_URL)

export class TranslateError extends Error {
  // code: offline | tooLong | rateLimited | unavailable | failed | notConfigured
  constructor(code) {
    super(code)
    this.code = code
  }
}

const SLOW_MS = 3000 // after this long, tell the user the server is probably waking up
const WAKE_DEADLINE_MS = 90_000
const POLL_MS = 4000
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function post(text, source, target, timeoutMs) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    return await fetch(`${TRANSLATE_URL}/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, source, target }),
      signal: ctrl.signal,
    })
  } finally {
    clearTimeout(timer)
  }
}

async function serverIsUp() {
  try {
    const r = await fetch(`${TRANSLATE_URL}/health`, { cache: 'no-store', signal: AbortSignal.timeout(POLL_MS) })
    return r.ok && (await r.json()).models_loaded === true
  } catch {
    return false // still asleep: the Space's wake-up page has no CORS headers, so fetch fails
  }
}

// Returns the translation, or throws TranslateError. onWaking() is called once if the server seems asleep.
export async function translateText(text, source, target, { onWaking = () => {} } = {}) {
  if (!TRANSLATE_URL) throw new TranslateError('notConfigured')
  if (text.length > MAX_TRANSLATE_CHARS) throw new TranslateError('tooLong')
  if (!navigator.onLine) throw new TranslateError('offline')

  let warned = false
  let slowTimer
  const waking = () => {
    clearTimeout(slowTimer) // already on the waking path: the "is it just slow?" check is no longer needed
    if (!warned) { warned = true; onWaking() }
  }
  // Slow answer: asleep, or just busy with a long text? Only say "waking up" if /health doesn't answer.
  slowTimer = setTimeout(async () => { if (!warned && !(await serverIsUp())) waking() }, SLOW_MS)
  const deadline = Date.now() + WAKE_DEADLINE_MS

  try {
    for (;;) {
      let res = null
      try {
        res = await post(text, source, target, Math.max(5000, deadline - Date.now()))
      } catch {
        if (!navigator.onLine) throw new TranslateError('offline')
      }
      if (res?.ok) return (await res.json()).translation
      if (res?.status === 413) throw new TranslateError('tooLong')
      if (res?.status === 429) throw new TranslateError('rateLimited')
      if (res && ![502, 503, 504].includes(res.status)) throw new TranslateError('failed')
      // No answer, or a gateway error: the Space is asleep or starting. Wait until it's up, then retry.
      waking()
      while (Date.now() < deadline && !(await serverIsUp())) await sleep(POLL_MS)
      if (Date.now() >= deadline) throw new TranslateError(navigator.onLine ? 'unavailable' : 'offline')
    }
  } finally {
    clearTimeout(slowTimer)
  }
}

// What the app calls. A quick phrase is translated from en.js / hi.js: instant, offline, human-checked,
// and works even without a server. Anything else goes to the server.
// Returns { text, say, from: 'phrase' | 'server' }.
export async function translate(text, source, target, options) {
  const phrase = findPhraseTranslation(text, source, target)
  if (phrase) return { ...phrase, from: 'phrase' }
  const translation = await translateText(text, source, target, options)
  return { text: translation, say: translation, from: 'server' }
}

export const canTranslate = (text, source, target) =>
  isTranslateConfigured() || Boolean(findPhraseTranslation(text, source, target))
