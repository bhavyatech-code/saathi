import { useEffect, useRef, useState } from 'react'
import { fmt, textLang, useI18n } from '../i18n'
import { DecodeError, Transcriber, decodeAudio, isModelCached, isPhone } from '../lib/whisper'
import { WHISPER_MODELS, modelFor } from '../lib/whisperModels'
import { cueAt, formatClock, normaliseCues, srtFileName, toSrt } from '../lib/subtitles'
import { MAX_TRANSLATE_CHARS, TranslateError, canTranslateLines, translateLines } from '../lib/translate'

const btn = 'min-h-14 min-w-12 rounded-2xl border-4 px-5 text-xl font-bold disabled:opacity-40'
const MODEL_KEY = 'saathi.videoModel'
const SIZE_KEY = 'saathi.subtitleSize'
const SIZE = { min: 20, max: 64, step: 2, initial: 32 }
const LONG_S = 5 * 60 // on phones, warn above this

const load = (key, fallback) => {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}
const save = (key, value) => {
  try { localStorage.setItem(key, String(value)) } catch { /* storage blocked */ }
}

// Video or audio file → subtitles, made on the device with Whisper (in a Web Worker). The file is
// never uploaded; only the speech model is downloaded once from Hugging Face.
export default function VideoMode({ active }) {
  const { lang, t, announce } = useI18n()

  const [model, setModel] = useState(() => (load(MODEL_KEY, 'fast') === 'accurate' ? 'accurate' : 'fast'))
  const [cached, setCached] = useState({ fast: false, accurate: false })
  const [file, setFile] = useState(null) // { file, url, isVideo }
  const [duration, setDuration] = useState(0)
  const [phase, setPhase] = useState('idle') // idle | reading | downloading | starting | transcribing | done | cancelled | error
  const [errorKey, setErrorKey] = useState(null)
  const [download, setDownload] = useState(0) // percent
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [cues, setCues] = useState([]) // [{ start, end, text, translation? }]
  const [cueLang, setCueLang] = useState(lang) // language the subtitles were made in
  const [view, setView] = useState('text') // 'text' (original) | 'translation'
  const [tr, setTr] = useState({ state: 'idle', code: null, done: 0, total: 0, fromServer: false })
  const [time, setTime] = useState(0)
  const [size, setSize] = useState(() => Number(load(SIZE_KEY, SIZE.initial)) || SIZE.initial)
  const [fullscreen, setFullscreen] = useState(false)
  const [device, setDevice] = useState(null) // 'webgpu' | 'wasm', for debugging (data-device)

  const transcriber = useRef(null)
  const decoded = useRef(null) // { file, audio } so a second run (other model) skips decoding
  const media = useRef(null)
  const stage = useRef(null)
  const pickRef = useRef(null)
  const runRef = useRef(0)
  const phone = useRef(isPhone()).current

  const refreshCached = () =>
    Promise.all(Object.keys(WHISPER_MODELS).map(isModelCached)).then(([fast, accurate]) => setCached({ fast, accurate }))

  useEffect(() => {
    refreshCached()
    const onFs = () => setFullscreen(document.fullscreenElement === stage.current)
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      transcriber.current?.cancel()
    }
  }, [])
  useEffect(() => () => file && URL.revokeObjectURL(file.url), [file])
  // Leaving the tab pauses the video; making subtitles carries on in the background.
  useEffect(() => { if (!active) media.current?.pause() }, [active])

  const useModel = modelFor(model, lang) // Hindi always uses Accurate
  const busy = ['reading', 'downloading', 'starting', 'transcribing'].includes(phase)
  const target = cueLang === 'hi' ? 'en' : 'hi'
  const field = view === 'translation' ? 'translation' : 'text'
  const shownLang = view === 'translation' ? target : cueLang
  const hasTranslation = cues.some((c) => c.translation != null)
  const active_ = cueAt(cues, time)
  const shown = active_ >= 0 ? cues[active_][field] ?? '' : ''

  const chooseModel = (m) => {
    setModel(m)
    save(MODEL_KEY, m)
  }

  const onPick = (e) => {
    const f = e.target.files?.[0]
    e.target.value = '' // picking the same file again still fires change
    if (!f) return
    transcriber.current?.cancel()
    runRef.current++
    setFile({ file: f, url: URL.createObjectURL(f), isVideo: f.type.startsWith('video/') })
    setDuration(0)
    setCues([])
    setPhase('idle')
    setErrorKey(null)
    setTr({ state: 'idle', code: null, done: 0, total: 0, fromServer: false })
    setView('text')
    setTime(0)
    announce(fmt(t.video.chosen, { name: f.name }))
  }

  const fail = (key) => {
    setPhase('error')
    setErrorKey(key)
    announce(t.video[key])
  }

  const run = async () => {
    if (!file || busy) return
    const id = ++runRef.current
    const language = lang
    setErrorKey(null)
    setCues([])
    setView('text')
    setTr({ state: 'idle', code: null, done: 0, total: 0, fromServer: false })
    setCueLang(language)
    setProgress({ done: 0, total: 0 })

    if (!cached[useModel] && !navigator.onLine) return fail('offline')

    setPhase('reading')
    announce(t.video.reading)
    let audio
    try {
      if (decoded.current?.file !== file.file) decoded.current = { file: file.file, ...(await decodeAudio(file.file)) }
      audio = decoded.current.audio
      if (!duration) setDuration(decoded.current.duration)
    } catch (e) {
      if (id === runRef.current) fail(e instanceof DecodeError ? 'decodeFailed' : 'failed')
      return
    }
    if (id !== runRef.current) return

    setPhase('starting')
    announce(t.video.starting)
    let collected = []
    let downloadAnnounced = false
    transcriber.current ??= new Transcriber()
    try {
      await transcriber.current.run({ audio, model: useModel, language }, (msg) => {
        if (id !== runRef.current) return
        if (msg.type === 'download') {
          const percent = Math.min(100, Math.floor((msg.loaded / msg.total) * 100))
          if (!downloadAnnounced) {
            downloadAnnounced = true
            announce(fmt(t.video.downloading, { percent }))
          }
          setPhase(percent >= 100 ? 'starting' : 'downloading')
          setDownload(percent)
        } else if (msg.type === 'ready') {
          setPhase('transcribing')
          setDevice(msg.device)
          setProgress({ done: 0, total: msg.total })
          announce(fmt(t.video.transcribing, { done: 1, total: msg.total }))
          refreshCached()
        } else if (msg.type === 'progress') {
          collected = normaliseCues([...collected, ...msg.cues])
          setCues(collected)
          setProgress({ done: msg.done, total: msg.total })
        }
      })
      if (id !== runRef.current) return
      if (!collected.length) return fail('noSpeech')
      setPhase('done')
      announce(fmt(t.video.done, { count: collected.length }))
    } catch (e) {
      if (id !== runRef.current) return
      if (e.cancelled) {
        setPhase('cancelled')
        announce(t.video.cancelled)
      } else fail(!navigator.onLine ? 'offline' : 'failed')
    } finally {
      refreshCached()
    }
  }

  const cancel = () => {
    transcriber.current?.cancel() // run() sees the rejection and reports "stopped"; lines so far are kept
  }

  const jump = (cue) => {
    const m = media.current
    if (!m) return
    m.currentTime = cue.start + 0.01
    setTime(cue.start + 0.01)
    m.play?.().catch(() => {})
  }

  const editCue = (i, value) => setCues((cs) => cs.map((c, k) => (k === i ? { ...c, [field]: value } : c)))

  const changeSize = (v) => {
    setSize(v)
    save(SIZE_KEY, v)
  }

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else stage.current?.requestFullscreen?.().catch(() => {})
  }

  const translateAll = async () => {
    const id = runRef.current
    setTr({ state: 'translating', code: null, done: 0, total: 0, fromServer: false })
    announce(t.translate.translating)
    try {
      const out = await translateLines(cues.map((c) => c.text), cueLang, target, {
        onWaking: () => { setTr((s) => ({ ...s, state: 'waking' })); announce(t.translate.waking) },
        onProgress: (done, total) => setTr((s) => ({ ...s, state: 'translating', done, total })),
      })
      if (id !== runRef.current) return
      setCues((cs) => cs.map((c, i) => ({ ...c, translation: out[i]?.text ?? '' })))
      setTr({ state: 'done', code: null, done: 0, total: 0, fromServer: out.some((o) => o.from === 'server') })
      setView('translation')
      announce(t.translate.done)
    } catch (e) {
      if (id !== runRef.current) return
      const code = e instanceof TranslateError ? e.code : 'failed'
      setTr({ state: 'error', code, done: 0, total: 0, fromServer: false })
      announce(fmt(t.translate[code] ?? t.translate.failed, { max: MAX_TRANSLATE_CHARS }))
    }
  }

  const srt = () => toSrt(cues, field)

  const copySrt = async () => {
    try {
      await navigator.clipboard.writeText(srt())
      announce(t.video.copied)
    } catch {
      announce(t.video.copyFailed)
    }
  }

  const downloadSrt = () => {
    const url = URL.createObjectURL(new Blob([srt()], { type: 'application/x-subrip;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = srtFileName(file?.file.name, shownLang)
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000) // a slow phone may still be saving it
    announce(t.video.downloadedSrt)
  }

  const percent =
    phase === 'downloading' ? download : phase === 'transcribing' && progress.total ? Math.round((progress.done / progress.total) * 100) : null
  const statusText = {
    reading: t.video.reading,
    downloading: fmt(t.video.downloading, { percent: download }),
    starting: t.video.starting,
    transcribing: fmt(t.video.transcribing, { done: Math.min(progress.done + 1, progress.total || 1), total: progress.total || 1 }),
  }[phase]
  const trBusy = tr.state === 'translating' || tr.state === 'waking'
  const showTranslate = cues.length > 0 && !busy && canTranslateLines(cues.map((c) => c.text), cueLang, target)

  const subtitle = shown && (
    <p
      lang={textLang(shown, shownLang)}
      style={{ fontSize: `${size}px` }}
      className="inline rounded-lg bg-black/90 box-decoration-clone px-3 py-1 font-bold leading-snug text-white whitespace-pre-line"
    >
      {shown}
    </p>
  )

  return (
    <section aria-labelledby="video-heading" data-device={device ?? undefined} className="flex flex-col gap-5">
      <h2 id="video-heading" className="text-3xl font-bold">{t.video.heading}</h2>
      <p className="text-xl">{t.video.intro}</p>

      {/* Model choice */}
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-xl font-semibold">{t.video.modelLabel}</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {['fast', 'accurate'].map((m) => (
            <button
              key={m}
              onClick={() => chooseModel(m)}
              disabled={busy || !WHISPER_MODELS[m].languages.includes(lang)}
              aria-pressed={useModel === m}
              className={`flex min-h-20 flex-col items-start gap-1 rounded-2xl border-4 px-5 py-3 text-left disabled:opacity-40 ${
                useModel === m ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-white bg-black text-white'
              }`}
            >
              <span className="text-2xl font-bold">
                {useModel === m && <span aria-hidden="true">✓ </span>}
                {t.video[m]}
              </span>
              <span className="text-lg">{fmt(t.video[`${m}Note`], { size: WHISPER_MODELS[m].mb })}</span>
              <span className="text-lg">{cached[m] ? t.video.downloaded : t.video.notDownloaded}</span>
            </button>
          ))}
        </div>
        {lang === 'hi' && <p className="text-xl">{t.video.hindiNeedsAccurate}</p>}
      </fieldset>

      <p className="text-xl">{fmt(t.video.language, { language: t.languageName })}</p>
      {phone && <p className="rounded-2xl border-4 border-dashed border-gray-400 p-4 text-xl">{t.video.phoneNote}</p>}

      <button onClick={() => pickRef.current?.click()} disabled={busy} className={`${btn} min-h-20 border-white bg-black text-2xl text-white`}>
        <span aria-hidden="true">🎬 </span>{t.video.pick}
      </button>
      <input ref={pickRef} type="file" accept="video/*,audio/*" onChange={onPick} className="hidden" tabIndex={-1} aria-hidden="true" />

      {file && (
        <p className="text-xl break-all">
          {fmt(t.video.chosen, { name: '' })}<span lang={textLang(file.file.name, lang)}>{file.file.name}</span>
          {duration > 0 && <span> ({formatClock(duration)})</span>}
        </p>
      )}
      {file && phone && duration > LONG_S && (
        <p role="alert" className="rounded-2xl border-4 border-yellow-300 p-4 text-xl">
          {fmt(t.video.longWarning, { minutes: Math.round(duration / 60) })}
        </p>
      )}

      {file && !busy && (
        <button onClick={run} className={`${btn} min-h-20 border-yellow-300 bg-yellow-300 text-2xl text-black`}>
          {t.video.start}
        </button>
      )}

      {busy && (
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-3 text-xl font-semibold">
            <span aria-hidden="true" className="inline-block size-4 animate-pulse rounded-full bg-yellow-300" />
            {statusText}
          </p>
          {percent !== null && (
            <div
              role="progressbar"
              aria-label={t.video.progressLabel}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="h-6 w-full overflow-hidden rounded-full border-2 border-white bg-black"
            >
              <div className="h-full bg-yellow-300 transition-[width]" style={{ width: `${percent}%` }} />
            </div>
          )}
          <button onClick={cancel} className={`${btn} border-red-400 bg-red-400 text-black`}>{t.video.cancel}</button>
        </div>
      )}

      {phase === 'error' && errorKey && <p role="alert" className="rounded-2xl border-4 border-yellow-300 p-4 text-xl">{t.video[errorKey]}</p>}
      {phase === 'cancelled' && <p className="text-xl">{t.video.cancelled}</p>}

      {/* Player with subtitles on top */}
      {file && (
        <div
          ref={stage}
          role="group"
          aria-label={t.video.playerLabel}
          className={`relative overflow-hidden rounded-2xl border-4 border-white bg-black ${fullscreen ? 'flex items-center' : ''}`}
        >
          {file.isVideo ? (
            <video
              ref={media}
              src={file.url}
              controls
              playsInline
              onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
              onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
              onSeeked={(e) => setTime(e.currentTarget.currentTime)}
              className={`w-full ${fullscreen ? 'h-full' : 'max-h-[70vh]'}`}
            />
          ) : (
            <>
              <div className="flex min-h-40 items-center justify-center p-4 text-center">{subtitle}</div>
              <audio
                ref={media}
                src={file.url}
                controls
                onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
                onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                onSeeked={(e) => setTime(e.currentTarget.currentTime)}
                className="w-full"
              />
            </>
          )}
          {file.isVideo && subtitle && (
            // Above the browser's own play bar, so both stay visible
            <div className="pointer-events-none absolute inset-x-0 bottom-16 px-3 text-center">{subtitle}</div>
          )}
          {fullscreen && (
            <button onClick={toggleFullscreen} className={`${btn} absolute right-3 top-3 border-white bg-black text-white`}>
              {t.video.exitFullscreen}
            </button>
          )}
        </div>
      )}

      {file && (
        <div className="flex flex-col gap-2">
          <label htmlFor="video-size" className="text-xl font-semibold">
            {t.video.sizeLabel}: <span aria-hidden="true">{size}</span>
          </label>
          <input
            id="video-size"
            type="range"
            min={SIZE.min}
            max={SIZE.max}
            step={SIZE.step}
            value={size}
            onChange={(e) => changeSize(Number(e.target.value))}
            className="h-12 w-full cursor-pointer"
          />
        </div>
      )}
      {file?.isVideo && document.fullscreenEnabled && (
        <button onClick={toggleFullscreen} className={`${btn} border-white bg-black text-white`}>
          <span aria-hidden="true">⛶ </span>{t.video.fullscreen}
        </button>
      )}

      {cues.length > 0 && (
        <>
          <p className="text-xl text-white">
            <span aria-hidden="true">⚠️ </span>{t.video.machineNote}
          </p>

          {/* Translation */}
          {showTranslate && (
            <button onClick={translateAll} disabled={trBusy} className={`${btn} border-white bg-black text-white`}>
              <span aria-hidden="true">🌐 </span>{t.video.translateTo[target]}
            </button>
          )}
          {trBusy && (
            <p className="flex items-center gap-3 text-xl font-semibold">
              <span aria-hidden="true" className="inline-block size-4 animate-pulse rounded-full bg-yellow-300" />
              {tr.state === 'waking'
                ? t.translate.waking
                : tr.total > 1
                  ? fmt(t.video.translateProgress, { done: Math.min(tr.done + 1, tr.total), total: tr.total })
                  : t.translate.translating}
            </p>
          )}
          {tr.state === 'error' && (
            <p role="alert" className="rounded-2xl border-4 border-yellow-300 p-4 text-xl">
              {fmt(t.translate[tr.code] ?? t.translate.failed, { max: MAX_TRANSLATE_CHARS })}
            </p>
          )}
          {hasTranslation && (
            <div role="group" aria-label={t.video.show} className="grid grid-cols-2 gap-3">
              {[
                ['text', t.video.original],
                ['translation', t.video.translation[target]],
              ].map(([v, label]) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  aria-pressed={view === v}
                  className={`${btn} ${view === v ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-white bg-black text-white'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {hasTranslation && view === 'translation' && tr.fromServer && <p className="text-xl">{t.translate.machineNote}</p>}

          {/* .srt */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button onClick={copySrt} className={`${btn} border-white bg-black text-white`}>{t.video.copySrt}</button>
            <button onClick={downloadSrt} disabled={busy} className={`${btn} border-white bg-black text-white`}>{t.video.downloadSrt}</button>
          </div>

          {/* Lines: tap the time to jump, edit the text */}
          <h3 className="text-2xl font-bold">{t.video.linesHeading}</h3>
          <p className="text-xl text-gray-200">{t.video.linesHint}</p>
          <ol className="flex flex-col gap-3">
            {cues.map((c, i) => {
              const at = formatClock(c.start)
              const value = c[field] ?? ''
              return (
                <li
                  key={`${c.start}-${i}`}
                  aria-current={i === active_ ? 'true' : undefined}
                  className={`flex gap-3 rounded-2xl border-4 p-2 ${i === active_ ? 'border-yellow-300' : 'border-gray-600'}`}
                >
                  <button
                    onClick={() => jump(c)}
                    aria-label={fmt(t.video.jumpTo, { time: at })}
                    className="min-h-12 min-w-20 shrink-0 rounded-xl border-2 border-white bg-black px-2 text-xl font-bold tabular-nums text-yellow-300"
                  >
                    {at}
                  </button>
                  <textarea
                    value={value}
                    onChange={(e) => editCue(i, e.target.value)}
                    aria-label={fmt(t.video.lineLabel, { n: i + 1, time: at })}
                    lang={textLang(value, shownLang)}
                    rows={2}
                    className="min-h-12 w-full resize-y rounded-xl border-2 border-white bg-black p-2 text-xl leading-snug text-white [field-sizing:content]"
                  />
                </li>
              )
            })}
          </ol>
        </>
      )}
    </section>
  )
}
