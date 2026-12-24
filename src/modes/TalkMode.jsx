import { useCallback, useEffect, useRef, useState } from 'react'
import { phraseSay, phraseText, textLang, useI18n } from '../i18n'
import { isSpeechSupported, loadVoices, pickVoice, speak, stopSpeaking, watchVoices } from '../lib/speech'
import BigView from '../components/BigView'
import TranslatePanel from '../components/TranslatePanel'
import VoiceCheck from '../components/VoiceCheck'

const btn = 'min-h-14 min-w-12 rounded-2xl border-4 px-5 text-xl font-bold disabled:opacity-40'

export default function TalkMode() {
  const { lang, t, announce } = useI18n()
  const [text, setText] = useState('')
  const [voices, setVoices] = useState([])
  const [speaking, setSpeaking] = useState(false)
  const [showBig, setShowBig] = useState(false)
  const [voiceCheck, setVoiceCheck] = useState(false)
  const pressTimer = useRef(null)

  useEffect(() => {
    loadVoices().then(setVoices)
    const unwatch = watchVoices(setVoices) // Android can add voices late
    return () => { unwatch(); stopSpeaking() }
  }, [])

  // Hidden Voice check: long-press the heading (TalkBack: double-tap and hold, which Chrome turns into
  // a context-menu event).
  const openVoiceCheck = () => {
    clearTimeout(pressTimer.current)
    setVoiceCheck(true)
    announce(t.voiceCheck.openHint)
  }
  const pressStart = () => { clearTimeout(pressTimer.current); pressTimer.current = setTimeout(openVoiceCheck, 800) }
  const pressEnd = () => clearTimeout(pressTimer.current)
  useEffect(() => () => clearTimeout(pressTimer.current), [])

  // voiceLang: 'hi' → hi-IN voice, 'en' → en-IN voice.
  const say = (spoken, voiceLang) => {
    if (!isSpeechSupported()) return announce(t.talk.noSpeech)
    if (!spoken.trim()) return announce(t.talk.emptyText)
    speak(spoken, voiceLang, voices, {
      onStart: () => { setSpeaking(true); announce(t.talk.speaking) },
      onEnd: () => setSpeaking(false),
    })
  }

  const sayPhrase = (p) => {
    setText(phraseText(p))
    say(phraseSay(p), lang) // phrases use the switch's voice
  }

  const closeBig = useCallback(() => setShowBig(false), [])
  // Voices this screen may use: the switch's (phrases) and the typed text's (Speak). Hint for each one missing.
  const missingVoices = voices.length === 0 ? [] :
    [...new Set([lang, textLang(text, lang)])].filter((l) => !pickVoice(voices, l))

  return (
    <section aria-labelledby="talk-heading" className="flex flex-col gap-6">
      <h2
        id="talk-heading"
        tabIndex={-1}
        className="select-none text-3xl font-bold [-webkit-touch-callout:none]"
        onPointerDown={pressStart}
        onPointerUp={pressEnd}
        onPointerLeave={pressEnd}
        onPointerCancel={pressEnd}
        onContextMenu={(e) => { e.preventDefault(); openVoiceCheck() }}
      >
        {t.talk.heading}
      </h2>

      {voiceCheck && <VoiceCheck onClose={() => { setVoiceCheck(false); document.getElementById('talk-heading')?.focus() }} />}

      {missingVoices.map((l) => (
        <p key={l} className="rounded-xl border-2 border-yellow-300 p-3 text-lg">{t.talk.noVoice[l]}</p>
      ))}

      {/* Text box: lang follows the script typed (Devanagari → hi, Latin → en); Speak uses the same voice */}
      <div className="flex flex-col gap-2">
        <label htmlFor="talk-text" className="text-xl font-semibold">{t.talk.inputLabel}</label>
        <textarea
          id="talk-text"
          lang={textLang(text, lang)}
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-2xl border-4 border-white bg-black p-4 text-2xl text-white placeholder:text-gray-400"
          placeholder={t.talk.placeholder}
        />
      </div>

      {/* Main actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {speaking ? (
          <button onClick={() => { stopSpeaking(); setSpeaking(false) }} className={`${btn} col-span-2 border-red-400 bg-red-400 text-black`}>
            <span aria-hidden="true">■ </span>{t.talk.stop}
          </button>
        ) : (
          <button onClick={() => say(text, textLang(text, lang))} disabled={!text.trim()} className={`${btn} col-span-2 border-yellow-300 bg-yellow-300 text-black`}>
            <span aria-hidden="true">🔊 </span>{t.talk.speak}
          </button>
        )}
        <button onClick={() => setShowBig(true)} disabled={!text.trim()} className={`${btn} border-white bg-black text-white`}>
          {t.talk.showBig}
        </button>
        <button onClick={() => { setText(''); announce(t.talk.cleared) }} disabled={!text} className={`${btn} border-white bg-black text-white`}>
          {t.talk.clear}
        </button>
      </div>

      {/* Translate typed text, then speak it in the other language (needs the internet) */}
      <TranslatePanel text={text} />

      {/* Quick phrases, in the app language */}
      <div className="flex flex-col gap-3">
        <h3 className="text-2xl font-bold">{t.talk.phrasesHeading}</h3>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Object.entries(t.phrases).map(([id, p]) => (
            <li key={id}>
              <button
                onClick={() => sayPhrase(p)}
                className="min-h-20 w-full rounded-2xl border-4 border-white bg-neutral-900 p-3 text-left text-xl font-semibold text-white active:bg-yellow-300 active:text-black"
              >
                {phraseText(p)}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {showBig && <BigView text={text} onClose={closeBig} />}
    </section>
  )
}
