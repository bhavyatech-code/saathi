import { useEffect, useRef, useState } from 'react'
import { fmt, textLang, useI18n } from '../i18n'
import { isSpeechSupported, loadVoices, speak, stopSpeaking } from '../lib/speech'
import { MAX_TRANSLATE_CHARS, TranslateError, canTranslate, translate } from '../lib/translate'

const btn = 'min-h-14 min-w-12 rounded-2xl border-4 px-5 text-xl font-bold disabled:opacity-40'

// "Translate to English / Hindi" for a piece of text, plus the result and a Speak button.
// The direction follows the text's script: Hindi text → English, English text → Hindi.
// Quick phrases are translated from en.js / hi.js without the server. Without a server, the panel only
// appears for quick phrases, so Talk and Read otherwise work exactly as before.
export default function TranslatePanel({ text, rate = 0.95 }) {
  const { lang, t, announce } = useI18n()
  const [state, setState] = useState('idle') // idle | translating | waking | done | error
  const [errorCode, setErrorCode] = useState(null)
  const [result, setResult] = useState(null) // { text, say, lang }
  const [speaking, setSpeaking] = useState(false)
  const [voices, setVoices] = useState([])
  const requestRef = useRef(0)

  const source = textLang(text, lang)
  const target = source === 'hi' ? 'en' : 'hi'

  useEffect(() => { loadVoices().then(setVoices) }, [])
  // A new text makes the old translation stale
  useEffect(() => {
    requestRef.current++
    setResult(null)
    setState('idle')
    setErrorCode(null)
  }, [text])

  if (!canTranslate(text, source, target)) return null

  const run = async () => {
    const id = ++requestRef.current
    setState('translating')
    setErrorCode(null)
    setResult(null)
    announce(t.translate.translating)
    try {
      const translation = await translate(text, source, target, {
        onWaking: () => { if (id === requestRef.current) { setState('waking'); announce(t.translate.waking) } },
      })
      if (id !== requestRef.current) return
      setResult({ ...translation, lang: target })
      setState('done')
      announce(t.translate.done)
    } catch (e) {
      if (id !== requestRef.current) return
      const code = e instanceof TranslateError ? e.code : 'failed'
      setErrorCode(code)
      setState('error')
      announce(fmt(t.translate[code] ?? t.translate.failed, { max: MAX_TRANSLATE_CHARS }))
    }
  }

  const speakResult = () => {
    if (!isSpeechSupported()) return announce(t.talk.noSpeech)
    speak(result.say, result.lang, voices, { rate, onStart: () => setSpeaking(true), onEnd: () => setSpeaking(false) })
  }
  const stop = () => { stopSpeaking(); setSpeaking(false) }

  const busy = state === 'translating' || state === 'waking'

  return (
    <div className="flex flex-col gap-3">
      <button onClick={run} disabled={!text.trim() || busy} className={`${btn} border-white bg-black text-white`}>
        <span aria-hidden="true">🌐 </span>{t.translate.to[target]}
      </button>

      {busy && (
        <p className="flex items-center gap-3 text-xl font-semibold">
          <span aria-hidden="true" className="inline-block size-4 animate-pulse rounded-full bg-yellow-300" />
          {state === 'waking' ? t.translate.waking : t.translate.translating}
        </p>
      )}

      {state === 'error' && (
        <p role="alert" className="rounded-2xl border-4 border-yellow-300 p-4 text-xl">
          {fmt(t.translate[errorCode] ?? t.translate.failed, { max: MAX_TRANSLATE_CHARS })}
        </p>
      )}

      {result && (
        <div className="flex flex-col gap-3 rounded-2xl border-4 border-yellow-300 p-4">
          <h3 className="text-xl font-semibold">{t.translate.resultLabel[result.lang]}</h3>
          <p lang={result.lang} className="whitespace-pre-line text-3xl leading-snug text-white">{result.text}</p>
          {speaking ? (
            <button onClick={stop} className={`${btn} border-red-400 bg-red-400 text-black`}>
              <span aria-hidden="true">■ </span>{t.translate.stop}
            </button>
          ) : (
            <button onClick={speakResult} className={`${btn} border-yellow-300 bg-yellow-300 text-black`}>
              <span aria-hidden="true">🔊 </span>{t.translate.speak}
            </button>
          )}
          {/* Quick phrases are human translations; the machine-translation warning is for server results */}
          {result.from === 'server' && <p className="text-lg text-gray-200">{t.translate.machineNote}</p>}
        </div>
      )}
    </div>
  )
}
