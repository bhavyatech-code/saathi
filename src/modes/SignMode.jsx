import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fmt, textLang, useI18n } from '../i18n'
import { FATAL_ERRORS, isRecognitionSupported, startSession } from '../lib/recognition'
import { SIGNS, SIGN_CATEGORIES, SIGN_CREDIT, coverage, signLabel, signUrl, toSigns } from '../lib/signs'
import { stopSpeaking } from '../lib/speech'

const btn = 'min-h-12 min-w-12 rounded-xl border-2 px-3 text-lg font-bold disabled:opacity-40'
const SIGN_COUNT = Object.keys(SIGNS).length

// Clips are fetched as blobs (not streamed with range requests), so the service worker can cache whole files and
// signs keep working offline after their first use.
const blobUrls = new Map()
async function clipUrl(id) {
  if (blobUrls.has(id)) return blobUrls.get(id)
  const res = await fetch(signUrl(id))
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const url = URL.createObjectURL(await res.blob())
  blobUrls.set(id, url)
  return url
}

// Type or speak → the words' Indian Sign Language clips, one after another, big, with the word underneath.
export default function SignMode({ active }) {
  const { lang, t, announce } = useI18n()
  const c = t.sign
  const [text, setText] = useState('')
  const [steps, setSteps] = useState([])
  const [index, setIndex] = useState(-1) // which step is on screen
  const [playing, setPlaying] = useState(false) // play-all: move on to the next sign when one ends
  const [slow, setSlow] = useState(false)
  const [src, setSrc] = useState(null)
  const [loadState, setLoadState] = useState('idle') // idle | loading | ready | failed
  const [listening, setListening] = useState(false)
  const [recError, setRecError] = useState(null)
  const videoRef = useRef(null)
  const recRef = useRef(null)

  const signed = useMemo(() => steps.map((s, i) => (s.sign ? i : -1)).filter((i) => i >= 0), [steps])
  const current = index >= 0 ? steps[index] : null
  const position = signed.indexOf(index) // 0-based among the signed words

  // Load the clip for the step on screen
  useEffect(() => {
    if (!current?.sign) { setSrc(null); setLoadState('idle'); return }
    let cancelled = false
    setLoadState('loading')
    clipUrl(current.sign)
      .then((url) => { if (!cancelled) { setSrc(url); setLoadState('ready') } })
      .catch(() => { if (!cancelled) { setSrc(null); setLoadState('failed'); setPlaying(false) } })
    return () => { cancelled = true }
  }, [current?.sign, index])

  // Say which sign is showing (TalkBack), in the word's own language
  useEffect(() => {
    if (current?.sign) announce(fmt(c.step, { n: position + 1, total: signed.length, word: current.text }), textLang(current.text, lang))
  }, [index, steps])

  useEffect(() => { if (videoRef.current) videoRef.current.playbackRate = slow ? 0.5 : 1 }, [slow, src])

  const goTo = (i, play = false) => { setIndex(i); setPlaying(play) }
  const next = () => { const n = signed[position + 1]; if (n !== undefined) goTo(n) }
  const previous = () => { const p = signed[position - 1]; if (p !== undefined) goTo(p) }
  const replay = () => { const v = videoRef.current; if (v) { v.currentTime = 0; v.play().catch(() => {}) } }

  const onEnded = () => {
    if (!playing) return
    const n = signed[position + 1]
    if (n === undefined) setPlaying(false)
    else setIndex(n)
  }

  const show = useCallback((words) => {
    const said = words.trim()
    if (!said) return announce(c.emptyText)
    const st = toSigns(said)
    setSteps(st)
    const first = st.findIndex((s) => s.sign)
    setIndex(first)
    setPlaying(first >= 0)
    const { signed: n, total } = coverage(st)
    announce(n ? fmt(c.coverage, { signed: n, total }) : c.noneFound)
    // Bring the player into view (after it renders)
    if (first >= 0) setTimeout(() => document.getElementById('sign-player')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 50)
  }, [announce, c])

  const showOne = (id) => {
    const label = signLabel(id, lang)
    setSteps([{ text: label.text, sign: id }])
    setIndex(0)
    setPlaying(false)
    document.getElementById('sign-player')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  const clear = () => {
    setText(''); setSteps([]); setIndex(-1); setPlaying(false)
    announce(c.cleared)
  }

  // Speak: one sentence, in the app language, then show its signs
  const startListening = () => {
    if (recRef.current) return
    stopSpeaking()
    setRecError(null)
    let finals = []
    let live = ''
    let heardNothing = false
    try {
      recRef.current = startSession(lang, {
        continuous: false,
        onResults: (f, l) => { finals = f; live = l; setText([...f, l].filter(Boolean).join(' ')) },
        onError: (code) => {
          if (code === 'no-speech') heardNothing = true
          else if (FATAL_ERRORS[code]) setRecError(FATAL_ERRORS[code])
        },
        onEnd: () => {
          const aborted = recRef.current === 'aborted'
          recRef.current = null
          setListening(false)
          if (aborted) return
          const said = (finals.join(' ') || live).trim()
          if (said) { setText(said); show(said) } else if (heardNothing) setRecError('heardNothing')
        },
      })
      setListening(true)
      announce(c.listening)
    } catch {
      recRef.current = null
      setRecError('error')
    }
  }
  const stopListening = () => { if (recRef.current && recRef.current !== 'aborted') recRef.current.stop() }

  // Leaving the tab: stop the mic and the clip
  useEffect(() => {
    if (active) return
    const rec = recRef.current
    if (rec && rec !== 'aborted') { recRef.current = 'aborted'; rec.abort() }
    setPlaying(false)
    videoRef.current?.pause()
  }, [active])

  const errorText =
    recError === 'heardNothing' ? c.heardNothing : recError && fmt(t.listen[recError] ?? t.listen.error, { start: c.speak })
  const recSupported = isRecognitionSupported()
  const { signed: nSigned, total } = coverage(steps)

  return (
    <section aria-labelledby="sign-heading" className="flex flex-col gap-5">
      <h2 id="sign-heading" className="text-3xl font-bold">{c.heading}</h2>
      <p className="text-xl">{c.intro}</p>
      <p className="rounded-xl border-2 border-yellow-300 p-3 text-lg">{fmt(c.limits, { n: SIGN_COUNT })}</p>

      {/* Input: type, or speak one sentence */}
      <div className="flex flex-col gap-2">
        <label htmlFor="sign-text" className="text-xl font-semibold">{c.inputLabel}</label>
        <textarea
          id="sign-text"
          lang={textLang(text, lang)}
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); show(text) } }}
          placeholder={c.placeholder}
          className="w-full rounded-2xl border-4 border-white bg-black p-4 text-2xl text-white placeholder:text-gray-400"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <button onClick={() => show(text)} disabled={!text.trim()} className={`${btn} col-span-2 min-h-14 border-yellow-300 bg-yellow-300 text-xl text-black sm:col-span-1`}>
          <span aria-hidden="true">🤟 </span>{c.show}
        </button>
        {recSupported && (
          <button
            onClick={listening ? stopListening : startListening}
            aria-pressed={listening}
            className={`${btn} min-h-14 text-xl ${listening ? 'border-red-400 bg-red-400 text-black' : 'border-white bg-black text-white'}`}
          >
            <span aria-hidden="true">{listening ? '■ ' : '🎤 '}</span>{listening ? c.stop : c.speak}
          </button>
        )}
        <button onClick={clear} disabled={!text && !steps.length} className={`${btn} min-h-14 border-white bg-black text-xl text-white`}>
          {c.clear}
        </button>
      </div>
      {errorText && <p role="alert" className="rounded-xl border-2 border-yellow-300 p-3 text-lg">{errorText}</p>}

      {/* The words, each marked with or without a sign; tap one to see it */}
      {steps.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-2xl font-bold">{c.wordsLabel}</h3>
          <p className="text-lg text-gray-200">{nSigned ? fmt(c.coverage, { signed: nSigned, total }) : c.noneFound}</p>
          <ul className="flex flex-wrap gap-2">
            {steps.map((s, i) => (
              <li key={i} lang={textLang(s.text, lang)}>
                {s.sign ? (
                  <button
                    onClick={() => goTo(i)}
                    aria-current={i === index ? 'step' : undefined}
                    className={`${btn} text-2xl ${i === index ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-yellow-300 bg-black text-yellow-300'}`}
                  >
                    {s.text}
                  </button>
                ) : (
                  <span className="inline-flex min-h-12 flex-col justify-center rounded-xl border-2 border-dashed border-gray-500 px-3 text-gray-300">
                    <span className="text-2xl">{s.text}</span>
                    <span className="text-base" lang={lang}>{c.noSign}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Player: the sign, big, with the word underneath */}
      {current?.sign && (
        <div id="sign-player" className="flex flex-col items-center gap-3 rounded-2xl border-4 border-yellow-300 p-3">
          <p className="text-lg text-gray-200">{fmt(c.counter, { n: position + 1, total: signed.length })}</p>
          {/* At most about half the screen tall, so the word and the controls fit underneath on a phone */}
          <div className="relative overflow-hidden rounded-xl bg-neutral-900" style={{ aspectRatio: '4 / 5', width: 'min(100%, 24rem, 42dvh)' }}>
            {src && (
              <video
                ref={videoRef}
                key={src}
                src={src}
                autoPlay
                muted
                playsInline
                loop={!playing}
                onEnded={onEnded}
                onLoadedMetadata={(e) => { e.currentTarget.playbackRate = slow ? 0.5 : 1 }}
                aria-label={fmt(c.videoLabel, { word: current.text })}
                className="h-full w-full object-cover"
              />
            )}
            {loadState === 'loading' && <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-xl">{c.loading}</p>}
            {loadState === 'failed' && <p role="alert" className="absolute inset-0 flex items-center justify-center p-4 text-center text-xl">{c.loadFailed}</p>}
          </div>
          <p className="text-center text-5xl font-extrabold text-yellow-300" lang={textLang(current.text, lang)}>{current.text}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button onClick={previous} disabled={position <= 0} aria-label={c.previous} className={`${btn} border-white bg-black text-white`}>
              <span aria-hidden="true">◀</span>
            </button>
            {signed.length > 1 && (
              <button
                onClick={() => (playing ? setPlaying(false) : (position === signed.length - 1 ? goTo(signed[0], true) : setPlaying(true)))}
                aria-pressed={playing}
                className={`${btn} ${playing ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-white bg-black text-white'}`}
              >
                <span aria-hidden="true">{playing ? '⏸ ' : '▶ '}</span>{playing ? c.pause : c.playAll}
              </button>
            )}
            <button onClick={replay} disabled={!src} className={`${btn} border-white bg-black text-white`}>
              <span aria-hidden="true">↺ </span>{c.replay}
            </button>
            <button
              onClick={() => setSlow((x) => !x)}
              aria-pressed={slow}
              className={`${btn} ${slow ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-white bg-black text-white'}`}
            >
              <span aria-hidden="true">🐢 </span>{c.slow}
            </button>
            <button onClick={next} disabled={position < 0 || position >= signed.length - 1} aria-label={c.next} className={`${btn} border-white bg-black text-white`}>
              <span aria-hidden="true">▶</span>
            </button>
          </div>
        </div>
      )}

      {/* Every sign, by group */}
      <details className="rounded-2xl border-2 border-white p-3">
        <summary className="min-h-12 cursor-pointer text-2xl font-bold">{fmt(c.browse, { n: SIGN_COUNT })}</summary>
        <p className="mt-2 text-lg">{c.browseHint}</p>
        {SIGN_CATEGORIES.map((cat) => (
          <div key={cat} className="mt-4 flex flex-col gap-2">
            <h3 className="text-xl font-bold text-yellow-300">{c.categories[cat]}</h3>
            <ul className="flex flex-wrap gap-2">
              {Object.values(SIGNS).filter((s) => s.category === cat).map((s) => {
                const label = signLabel(s.id, lang)
                return (
                  <li key={s.id}>
                    <button onClick={() => showOne(s.id)} lang={label.lang} className={`${btn} border-white bg-black text-white`}>
                      {label.text}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </details>

      <p className="text-base text-gray-300">
        {fmt(c.credit, SIGN_CREDIT)}{' '}
        <a href={SIGN_CREDIT.url} target="_blank" rel="noreferrer" className="underline">{c.creditLink}</a>
      </p>
    </section>
  )
}
