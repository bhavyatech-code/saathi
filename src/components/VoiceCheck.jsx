import { useEffect, useState } from 'react'
import { DICTS, LANG_KEYS, fmt, phraseSay, useI18n } from '../i18n'
import { VOICE_LANGS, liveVoices, loadVoices, pickVoice, speak, watchVoices } from '../lib/speech'

const btn = 'min-h-12 rounded-xl border-2 border-white bg-black px-3 text-lg font-bold text-white'

// Hidden diagnostics (long-press the Talk heading): the voices the browser reports, and which one the app
// would use for each language. Voice names and tags come from the browser, so they get lang="en".
export default function VoiceCheck({ onClose }) {
  const { t, announce } = useI18n()
  const c = t.voiceCheck
  const [voices, setVoices] = useState(liveVoices)

  useEffect(() => {
    loadVoices().then(setVoices)
    return watchVoices(setVoices)
  }, [])

  const refresh = () => {
    const now = liveVoices()
    setVoices(now)
    announce(fmt(c.count, { n: now.length }))
  }

  // A quick phrase in each language, so the test is human-written text in that language
  const test = (l) => speak(phraseSay(Object.values(DICTS[l].phrases)[0]), l, voices)

  return (
    <section aria-labelledby="voice-check-heading" className="flex flex-col gap-3 rounded-2xl border-4 border-yellow-300 p-4">
      <h3 id="voice-check-heading" className="text-2xl font-bold">{c.heading}</h3>
      <p className="text-xl">{voices.length ? fmt(c.count, { n: voices.length }) : c.none}</p>

      <ul className="flex flex-col gap-2">
        {LANG_KEYS.map((l) => {
          const v = pickVoice(voices, l)
          return (
            <li key={l} className="flex flex-wrap items-center gap-3 text-xl">
              <span>
                {fmt(c.chosen, { language: c.languages[l] })}{' '}
                {v ? <span lang="en">{v.name} ({v.lang})</span> : fmt(c.noneChosen, { code: VOICE_LANGS[l].code })}
              </span>
              <button onClick={() => test(l)} className={btn}>
                <span aria-hidden="true">🔊 </span>{fmt(c.test, { language: c.languages[l] })}
              </button>
            </li>
          )
        })}
      </ul>

      {voices.length > 0 && (
        <ol aria-label={c.listLabel} className="flex max-h-80 flex-col gap-1 overflow-y-auto rounded-xl bg-neutral-900 p-3 text-lg">
          {voices.map((v, i) => (
            <li key={`${v.voiceURI}-${i}`}>
              <span lang="en">{v.name} · {v.lang}</span>
              {' · '}{v.localService ? c.local : c.network}
              {v.default && <> · {c.isDefault}</>}
            </li>
          ))}
        </ol>
      )}

      <div className="flex flex-wrap gap-2">
        <button onClick={refresh} className={btn}>{c.refresh}</button>
        <button onClick={onClose} className={btn}>{c.close}</button>
      </div>
    </section>
  )
}
