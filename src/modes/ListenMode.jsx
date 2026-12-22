import { useEffect, useRef, useState } from 'react'
import { fmt, textLang, useI18n } from '../i18n'
import { FATAL_ERRORS, isRecognitionSupported, startSession } from '../lib/recognition'

const btn = 'min-h-14 min-w-12 rounded-2xl border-4 px-5 text-xl font-bold disabled:opacity-40'
const SIZE_KEY = 'saathi.captionSize'
const SIZE = { min: 24, max: 96, step: 4, initial: 48 }

function savedSize() {
  let n = 0
  try { n = Number(localStorage.getItem(SIZE_KEY)) } catch { /* storage blocked */ }
  return n >= SIZE.min && n <= SIZE.max ? n : SIZE.initial
}

// Live captions. `active` is false while another mode's tab is shown: listening stops then.
export default function ListenMode({ active }) {
  const { lang, t, announce } = useI18n()
  const supported = isRecognitionSupported()

  const [lines, setLines] = useState([]) // finished lines: { text, lang }
  const [interim, setInterim] = useState('') // the line still being spoken
  const [listening, setListening] = useState(false)
  const [errorKey, setErrorKey] = useState(null) // key under t.listen, so it re-translates on language switch
  const [size, setSize] = useState(savedSize)

  const wantRef = useRef(false) // the user has pressed Start and not Stop
  const recRef = useRef(null)
  const restartRef = useRef(null)
  const langRef = useRef(lang)
  const baseRef = useRef(0) // lines kept from earlier sessions
  const skipRef = useRef(0) // finals of this session hidden by Clear
  const boxRef = useRef(null)
  const stickRef = useRef(true) // follow the newest line unless the user scrolled up
  const wakeRef = useRef(null)

  const begin = () => {
    clearTimeout(restartRef.current)
    setLines((prev) => { baseRef.current = prev.length; return prev })
    skipRef.current = 0
    const sessionLang = langRef.current
    try {
      recRef.current = startSession(sessionLang, {
        onResults: (finals, live) => {
          const shown = finals.slice(skipRef.current).map((text) => ({ text, lang: sessionLang }))
          setLines((prev) => [...prev.slice(0, baseRef.current), ...shown])
          setInterim(live)
        },
        onError: (code) => {
          if (!FATAL_ERRORS[code]) return // silence or our own abort: onEnd restarts
          wantRef.current = false
          setErrorKey(FATAL_ERRORS[code])
        },
        onEnd: () => {
          setInterim('')
          recRef.current = null
          // Chrome stops after a silence: start again while the user has not pressed Stop.
          if (wantRef.current) restartRef.current = setTimeout(begin, 250)
          else setListening(false)
        },
      })
    } catch {
      if (wantRef.current) restartRef.current = setTimeout(begin, 1000) // previous session still closing
    }
  }

  const start = () => {
    setErrorKey(null)
    wantRef.current = true
    setListening(true)
    announce(t.listen.listening)
    begin()
  }

  const stop = (quiet = false) => {
    wantRef.current = false
    clearTimeout(restartRef.current)
    recRef.current?.stop() // delivers the last final result, then onEnd
    setListening(false)
    if (!quiet) announce(t.listen.stopped)
  }

  const clear = () => {
    skipRef.current += lines.length - baseRef.current // hide this session's finals already received
    baseRef.current = 0
    setLines([])
    setInterim('')
    announce(t.listen.cleared)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(lines.map((l) => l.text).join('\n'))
      announce(t.listen.copied)
    } catch {
      announce(t.listen.copyFailed)
    }
  }

  // The header switch changes the recognition language: restart the session in the new one.
  useEffect(() => {
    langRef.current = lang
    if (wantRef.current) recRef.current?.stop()
  }, [lang])

  // Leaving the tab stops listening; leaving the page aborts it.
  useEffect(() => { if (!active && wantRef.current) stop(true) }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { wantRef.current = false; clearTimeout(restartRef.current); recRef.current?.abort() }, [])

  // Keep the screen on while listening (free Screen Wake Lock API, where available).
  useEffect(() => {
    if (!listening || !navigator.wakeLock) return
    const lock = () => navigator.wakeLock.request('screen').then((l) => (wakeRef.current = l)).catch(() => {})
    const onVisible = () => document.visibilityState === 'visible' && lock()
    lock()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      wakeRef.current?.release().catch(() => {})
      wakeRef.current = null
    }
  }, [listening])

  // Auto-scroll to the newest line.
  useEffect(() => {
    const box = boxRef.current
    if (box && stickRef.current) box.scrollTop = box.scrollHeight
  }, [lines, interim, size])

  const onScroll = () => {
    const b = boxRef.current
    stickRef.current = b.scrollHeight - b.scrollTop - b.clientHeight < 48
  }

  const changeSize = (n) => {
    setSize(n)
    try { localStorage.setItem(SIZE_KEY, String(n)) } catch { /* ignore */ }
  }

  if (!supported) {
    return (
      <section aria-labelledby="listen-heading" className="flex flex-col gap-6">
        <h2 id="listen-heading" className="text-3xl font-bold">{t.listen.heading}</h2>
        <p role="alert" className="rounded-2xl border-4 border-yellow-300 p-4 text-2xl">{t.listen.unsupported}</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="listen-heading" className="flex flex-col gap-5">
      <h2 id="listen-heading" className="text-3xl font-bold">{t.listen.heading}</h2>

      {errorKey && (
        <p role="alert" className="rounded-2xl border-4 border-yellow-300 p-4 text-xl">
          {fmt(t.listen[errorKey], { start: t.listen.start })}
        </p>
      )}

      {/* Controls */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {listening ? (
          <button onClick={() => stop()} className={`${btn} col-span-2 border-red-400 bg-red-400 text-black`}>
            <span aria-hidden="true">■ </span>{t.listen.stop}
          </button>
        ) : (
          <button onClick={start} className={`${btn} col-span-2 border-yellow-300 bg-yellow-300 text-black`}>
            <span aria-hidden="true">🎤 </span>{t.listen.start}
          </button>
        )}
        <button onClick={clear} disabled={!lines.length && !interim} className={`${btn} border-white bg-black text-white`}>
          {t.listen.clear}
        </button>
        <button onClick={copy} disabled={!lines.length} className={`${btn} border-white bg-black text-white`}>
          {t.listen.copy}
        </button>
      </div>

      {/* Visible status, as text and not only colour */}
      {listening && (
        <p className="flex items-center gap-3 text-xl font-semibold">
          <span aria-hidden="true" className="inline-block size-4 animate-pulse rounded-full bg-red-500" />
          {t.listen.listening}
        </p>
      )}

      {/* Caption size */}
      <div className="flex flex-col gap-2">
        <label htmlFor="caption-size" className="text-xl font-semibold">
          {t.listen.sizeLabel}: <span aria-hidden="true">{size}</span>
        </label>
        <input
          id="caption-size"
          type="range"
          min={SIZE.min}
          max={SIZE.max}
          step={SIZE.step}
          value={size}
          aria-valuetext={String(size)}
          onChange={(e) => changeSize(Number(e.target.value))}
          className="h-12 w-full cursor-pointer accent-yellow-300"
        />
      </div>

      {/* Captions: finished lines in full white; the line being spoken dimmed and in italics */}
      <div
        ref={boxRef}
        onScroll={onScroll}
        role="log"
        aria-label={t.listen.captionsLabel}
        aria-live="polite"
        tabIndex={0}
        style={{ fontSize: `${size}px` }}
        className="h-[55vh] min-h-64 overflow-y-auto rounded-2xl border-4 border-white bg-black p-4 font-semibold leading-snug"
      >
        {!lines.length && !interim && (
          <p className="text-xl font-normal text-gray-300">{fmt(t.listen.empty, { start: t.listen.start })}</p>
        )}
        {lines.map((l, i) => (
          <p key={i} lang={textLang(l.text, l.lang)} className="mb-3 text-white">{l.text}</p>
        ))}
        {interim && (
          <p aria-hidden="true" lang={textLang(interim, lang)} className="mb-3 italic text-gray-400">{interim}</p>
        )}
      </div>
    </section>
  )
}
