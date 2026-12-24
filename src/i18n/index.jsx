import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import en from './en'
import hi from './hi'

export const DICTS = { en, hi }
export const LANG_KEYS = Object.keys(DICTS)
const STORAGE_KEY = 'saathi.lang'

// Saved choice first, else Hindi if the phone's language starts with "hi", else English.
function initialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved in DICTS) return saved
  } catch { /* storage blocked: fall through */ }
  const phone = navigator.languages?.[0] || navigator.language || ''
  return phone.toLowerCase().startsWith('hi') ? 'hi' : 'en'
}

// Language of a piece of free text, by its main script: more Devanagari than Latin letters means Hindi.
// (Majority, not "any", so a stray misread Devanagari mark in English OCR text doesn't switch the voice.)
// Put the result in a `lang` attribute so TalkBack picks the matching voice, and use it to pick the speech voice.
export function textLang(text, fallback) {
  const dev = text?.match(/[\u0900-\u097F]/g)?.length ?? 0
  const latin = text?.match(/[A-Za-z]/g)?.length ?? 0
  if (!dev && !latin) return fallback
  return dev >= latin ? 'hi' : 'en'
}

// Fill {name} placeholders: fmt(t.modes.selected, { mode: t.modes.listen }).
export const fmt = (str, vars) => str.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m)

// A phrase is either a string or { text, say }.
export const phraseText = (p) => (typeof p === 'string' ? p : p.text)
export const phraseSay = (p) => (typeof p === 'string' ? p : p.say)

// If text is exactly one of the quick phrases in `source` (ignoring surrounding and repeated spaces),
// return the same phrase in `target`, human-written in en.js / hi.js: { text, say }. Otherwise null.
const normalise = (s) => s.trim().replace(/\s+/g, ' ')
export function findPhraseTranslation(text, source, target) {
  const wanted = normalise(text ?? '')
  if (!wanted || !DICTS[source] || !DICTS[target]) return null
  for (const [id, phrase] of Object.entries(DICTS[source].phrases)) {
    if (normalise(phraseText(phrase)) === wanted) {
      const p = DICTS[target].phrases[id]
      return { text: phraseText(p), say: phraseSay(p) }
    }
  }
  return null
}

const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang)
  const [announcement, setAnnouncement] = useState({ text: '', lang })
  const t = DICTS[lang]

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = DICTS[lang].appName
  }, [lang])

  // Message for TalkBack, read out through the live region below. Pass inLang when the text is in
  // the other language (e.g. a conversation message), so TalkBack uses the matching voice.
  const announce = useCallback((text, inLang) => setAnnouncement({ text, lang: inLang }), [])

  const setLang = useCallback((next) => {
    setLangState(next)
    try { localStorage.setItem(STORAGE_KEY, next) } catch { /* ignore */ }
    announce(DICTS[next].languageChanged, next)
  }, [announce])

  return (
    <I18nContext.Provider value={{ lang, setLang, t, announce: (text, inLang = lang) => announce(text, inLang) }}>
      {children}
      <p role="status" aria-live="polite" lang={announcement.lang} className="sr-only">
        {announcement.text}
      </p>
    </I18nContext.Provider>
  )
}

export const useI18n = () => useContext(I18nContext)

// Dev-only guard: both dictionaries must have exactly the same keys.
if (import.meta.env.DEV) {
  const keys = (o, p = '') =>
    Object.entries(o).flatMap(([k, v]) =>
      v && typeof v === 'object' && !('say' in v) ? keys(v, `${p}${k}.`) : [`${p}${k}`])
  const [a, b] = [new Set(keys(en)), new Set(keys(hi))]
  const missing = [...[...a].filter((k) => !b.has(k)).map((k) => `hi.${k}`), ...[...b].filter((k) => !a.has(k)).map((k) => `en.${k}`)]
  if (missing.length) console.error('i18n: missing keys', missing)
}
