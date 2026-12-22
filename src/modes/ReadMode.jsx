import { useEffect, useRef, useState } from 'react'
import { fmt, textLang, useI18n } from '../i18n'
import { cleanOcrText, getOcrWorker, preprocessPhoto, setOcrLogger, terminateOcrWorker } from '../lib/ocr'
import { assessWords, wordsFromBlocks } from '../lib/ocrQuality'
import TranslatePanel from '../components/TranslatePanel'
import { isSpeechSupported, loadVoices, speak, stopSpeaking } from '../lib/speech'

const btn = 'min-h-14 min-w-12 rounded-2xl border-4 px-5 text-xl font-bold disabled:opacity-40'
const RATE_KEY = 'saathi.readRate'
const AUTO_KEY = 'saathi.autoRead'
const RATE = { min: 0.5, max: 2, step: 0.1, initial: 1 }
// Tesseract's mean word confidence, 0–100. Below UNREADABLE (or if ocrQuality finds mostly gibberish)
// the guess is hidden and not spoken; between UNREADABLE and LOW_CONFIDENCE it is shown and spoken after a warning.
const UNREADABLE = 30
const LOW_CONFIDENCE = 60

const load = (key, fallback) => {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}
const save = (key, value) => {
  try { localStorage.setItem(key, String(value)) } catch { /* storage blocked */ }
}

// Photo → text → voice. OCR runs on the phone with Tesseract.js, loaded the first time this tab opens.
export default function ReadMode({ active }) {
  const { lang, t, announce } = useI18n()

  const [engine, setEngine] = useState('idle') // idle | loading | ready | error
  const [phase, setPhase] = useState('idle') // idle | reading | done | failed
  const [progress, setProgress] = useState(0)
  const [photoUrl, setPhotoUrl] = useState(null)
  const [text, setText] = useState('')
  const [quality, setQuality] = useState(null) // null | 'ok' | 'low' | 'unclear' | 'none'
  const [voices, setVoices] = useState([])
  const [speaking, setSpeaking] = useState(false)
  const [rate, setRate] = useState(() => {
    const r = Number(load(RATE_KEY, RATE.initial))
    return r >= RATE.min && r <= RATE.max ? r : RATE.initial
  })
  const [autoRead, setAutoRead] = useState(() => load(AUTO_KEY, 'true') === 'true')

  const cameraRef = useRef(null)
  const galleryRef = useRef(null)
  const lastAnnouncedRef = useRef(0)

  // First time the tab opens: load Tesseract and the language files in the background.
  useEffect(() => {
    if (!active || engine !== 'idle') return
    setEngine('loading')
    loadVoices().then(setVoices)
    getOcrWorker().then(() => setEngine('ready'), () => setEngine('error'))
  }, [active, engine])

  // Leaving the tab stops reading aloud (so Listen doesn't caption the phone's own voice).
  useEffect(() => { if (!active) { stopSpeaking(); setSpeaking(false) } }, [active])
  useEffect(() => () => { setOcrLogger(() => {}); terminateOcrWorker() }, [])
  useEffect(() => () => photoUrl && URL.revokeObjectURL(photoUrl), [photoUrl])

  const readAloud = (str, { warning } = {}) => {
    if (!isSpeechSupported()) return announce(t.talk.noSpeech)
    const done = () => setSpeaking(false)
    const begin = () => setSpeaking(true)
    // A warning ("Text may be wrong…") is spoken first, in the app language, then the text (if any).
    const hasText = Boolean(str.trim())
    if (warning) speak(warning, lang, voices, { rate, onStart: begin, onEnd: hasText ? undefined : done })
    if (hasText) speak(str, textLang(str, lang), voices, { rate, onStart: begin, onEnd: done, cancel: !warning })
  }

  const stop = () => { stopSpeaking(); setSpeaking(false) }

  const onPhoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // so choosing the same photo again still triggers a read
    if (!file) return
    stop()
    setPhotoUrl(URL.createObjectURL(file))
    setText('')
    setQuality(null)
    setProgress(0)
    setPhase('reading')
    lastAnnouncedRef.current = 0
    announce(fmt(t.read.progress, { percent: 0 }))

    setOcrLogger((m) => {
      if (m.status !== 'recognizing text') return
      const pct = Math.round(m.progress * 100)
      setProgress(pct)
      // Announce every 20% so TalkBack users know it's working, without flooding them
      const step = Math.floor(pct / 20) * 20
      if (step > lastAnnouncedRef.current && step < 100) {
        lastAnnouncedRef.current = step
        announce(fmt(t.read.progress, { percent: step }))
      }
    })

    try {
      const [worker, canvas] = await Promise.all([getOcrWorker(), preprocessPhoto(file)])
      setEngine('ready')
      const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true }) // blocks give per-word confidence
      const raw = cleanOcrText(data.text || '')
      const { gibberish } = assessWords(wordsFromBlocks(data.blocks))
      const q = !raw ? 'none'
        : data.confidence < UNREADABLE || gibberish ? 'unclear'
        : data.confidence < LOW_CONFIDENCE ? 'low' : 'ok'
      const found = q === 'unclear' ? '' : raw // too unreliable to show or speak
      setText(found)
      setQuality(q)
      setPhase('done')
      setProgress(100)
      const message = { none: t.read.noText, unclear: t.read.unclear, low: t.read.lowConfidence, ok: t.read.done }[q]
      if (autoRead) readAloud(found, { warning: q === 'ok' ? null : message })
      else announce(message)
    } catch {
      setPhase('failed')
      setEngine((s) => (s === 'loading' ? 'error' : s))
      announce(t.read.failed)
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      announce(t.read.copied)
    } catch {
      announce(t.read.copyFailed)
    }
  }

  const changeRate = (r) => { setRate(r); save(RATE_KEY, r) }
  const toggleAuto = () => { setAutoRead((v) => { save(AUTO_KEY, !v); return !v }) }

  const reading = phase === 'reading'

  return (
    <section aria-labelledby="read-heading" className="flex flex-col gap-5">
      <h2 id="read-heading" className="text-3xl font-bold">{t.read.heading}</h2>

      {/* Photo buttons: the camera opens directly on phones; on computers both open a file picker */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button onClick={() => cameraRef.current?.click()} disabled={reading} className={`${btn} min-h-20 border-yellow-300 bg-yellow-300 text-2xl text-black`}>
          <span aria-hidden="true">📷 </span>{t.read.takePhoto}
        </button>
        <button onClick={() => galleryRef.current?.click()} disabled={reading} className={`${btn} border-white bg-black text-white`}>
          <span aria-hidden="true">🖼️ </span>{t.read.gallery}
        </button>
      </div>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={onPhoto} className="hidden" tabIndex={-1} aria-hidden="true" />
      <input ref={galleryRef} type="file" accept="image/*" onChange={onPhoto} className="hidden" tabIndex={-1} aria-hidden="true" />

      {/* Auto-read switch: on by default, so blind users hear the text without finding another button */}
      <button
        role="switch"
        aria-checked={autoRead}
        onClick={toggleAuto}
        className="flex min-h-14 items-center justify-between gap-4 rounded-2xl border-4 border-white bg-black px-5 text-left text-xl font-bold text-white"
      >
        <span>{t.read.autoRead}</span>
        <span aria-hidden="true" className={`rounded-xl px-3 py-1 ${autoRead ? 'bg-yellow-300 text-black' : 'border-2 border-gray-400 text-gray-300'}`}>
          {autoRead ? t.read.on : t.read.off}
        </span>
      </button>

      {engine === 'loading' && !reading && <p className="text-xl text-gray-200">{t.read.preparing}</p>}
      {engine === 'error' && <p role="alert" className="rounded-2xl border-4 border-yellow-300 p-4 text-xl">{t.read.loadFailed}</p>}

      {reading && (
        <div className="flex flex-col gap-2">
          <p className="text-xl font-semibold">{fmt(t.read.progress, { percent: progress })}</p>
          <div
            role="progressbar"
            aria-label={t.read.progressLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-6 w-full overflow-hidden rounded-full border-2 border-white bg-black"
          >
            <div className="h-full bg-yellow-300 transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {phase === 'failed' && <p role="alert" className="rounded-2xl border-4 border-yellow-300 p-4 text-xl">{t.read.failed}</p>}
      {quality === 'low' && <p role="alert" className="rounded-2xl border-4 border-yellow-300 p-4 text-xl">{t.read.lowConfidence}</p>}
      {quality === 'unclear' && <p role="alert" className="rounded-2xl border-4 border-yellow-300 p-4 text-xl">{t.read.unclear}</p>}
      {quality === 'none' && <p role="alert" className="rounded-2xl border-4 border-yellow-300 p-4 text-xl">{t.read.noText}</p>}

      {photoUrl && (
        <img src={photoUrl} alt={t.read.photoAlt} className="max-h-72 w-full rounded-2xl border-4 border-white object-contain" />
      )}

      {/* Text found: very large and editable, so a misread word can be fixed before reading or copying */}
      {phase === 'idle' && !photoUrl ? (
        <p className="rounded-2xl border-4 border-dashed border-gray-400 p-4 text-xl text-gray-200">{t.read.empty}</p>
      ) : (
        <div className="flex flex-col gap-2">
          <label htmlFor="read-text" className="text-xl font-semibold">{t.read.textLabel}</label>
          <textarea
            id="read-text"
            lang={textLang(text, lang)}
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-2xl border-4 border-white bg-black p-4 text-3xl leading-snug text-white"
          />
        </div>
      )}

      {/* Translate the found text (needs the internet; Read itself stays on the phone) */}
      {text.trim() && <TranslatePanel text={text} rate={rate} />}

      {/* Always shown: OCR can misread a single letter, and with medicines that matters */}
      <p className="flex gap-2 text-xl text-white">
        <span aria-hidden="true">⚠️</span>
        <span>{t.read.medicineNote}</span>
      </p>

      {/* Read aloud / Stop / Copy */}
      <div className="grid grid-cols-2 gap-3">
        {speaking ? (
          <button onClick={stop} className={`${btn} border-red-400 bg-red-400 text-black`}>
            <span aria-hidden="true">■ </span>{t.read.stop}
          </button>
        ) : (
          <button onClick={() => readAloud(text)} disabled={!text.trim()} className={`${btn} border-yellow-300 bg-yellow-300 text-black`}>
            <span aria-hidden="true">🔊 </span>{t.read.readAloud}
          </button>
        )}
        <button onClick={copy} disabled={!text.trim()} className={`${btn} border-white bg-black text-white`}>
          {t.read.copy}
        </button>
      </div>

      {/* Speed: applies the next time text is read */}
      <div className="flex flex-col gap-2">
        <label htmlFor="read-speed" className="text-xl font-semibold">
          {t.read.speedLabel}: <span aria-hidden="true">{rate.toFixed(1)}×</span>
        </label>
        <input
          id="read-speed"
          type="range"
          min={RATE.min}
          max={RATE.max}
          step={RATE.step}
          value={rate}
          aria-valuetext={fmt(t.read.speedValue, { rate: rate.toFixed(1) })}
          onChange={(e) => changeRate(Number(e.target.value))}
          className="h-12 w-full cursor-pointer"
        />
      </div>
    </section>
  )
}
