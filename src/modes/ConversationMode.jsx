import { useEffect, useReducer, useRef, useState } from 'react'
import { DICTS, LANG_KEYS, fmt, phraseSay, phraseText, textLang, useI18n } from '../i18n'
import { FATAL_ERRORS, isRecognitionSupported, startSession } from '../lib/recognition'
import { isSpeechSupported, loadVoices, speak, stopSpeaking } from '../lib/speech'
import { canTranslate, translate } from '../lib/translate'
import {
  conversationReducer,
  conversationText,
  createMessage,
  needsTranslation,
  readerOf,
  shownTo,
  speechFor,
} from '../lib/conversation'

const btn = 'min-h-14 min-w-12 rounded-2xl border-4 px-4 text-xl font-bold disabled:opacity-40'
const OTHER_LANG_KEY = 'saathi.otherLang'
const AUTO_KEY = 'saathi.autoTranslate'

const load = (key, fallback) => {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}
const save = (key, value) => {
  try { localStorage.setItem(key, String(value)) } catch { /* storage blocked */ }
}

// One phone, two people. The bottom half is the user's (deaf or mute; language from the header
// switch): type or tap a phrase, and it is spoken aloud and shown on the other half. The top half is
// turned 180° to face a hearing person across a table, in their own language: they tap to speak and
// their words appear as large captions on the user's half. Messages can be translated between the two.
export default function ConversationMode({ active }) {
  const { lang, t, announce } = useI18n()
  const [otherLang, setOtherLang] = useState(() => (load(OTHER_LANG_KEY, lang) in DICTS ? load(OTHER_LANG_KEY, lang) : lang))
  const [autoTranslate, setAutoTranslate] = useState(() => load(AUTO_KEY, 'true') !== 'false')
  const [messages, dispatch] = useReducer(conversationReducer, [])
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [recError, setRecError] = useState(null) // key under listen.* or 'heardNothing'
  const [voices, setVoices] = useState([])

  const them = DICTS[otherLang] // the top half speaks the other person's language
  const langs = { me: lang, them: otherLang }
  const langsRef = useRef(langs)
  langsRef.current = langs
  const autoRef = useRef(autoTranslate)
  autoRef.current = autoTranslate
  const voicesRef = useRef(voices)
  voicesRef.current = voices

  const recRef = useRef(null)
  const finalsRef = useRef([])
  const lastInterimRef = useRef('')
  const heardNothingRef = useRef(false)
  const abortedRef = useRef(false)
  const generationRef = useRef(0) // bumped by Clear, so late translations of cleared messages are dropped
  const rootRef = useRef(null)
  const myListRef = useRef(null)
  const theirListRef = useRef(null)
  const wakeRef = useRef(null)

  useEffect(() => {
    loadVoices().then(setVoices)
  }, [])

  const update = (id, changes) => dispatch({ type: 'update', id, changes })

  // Add a message, translate it for the other side if needed, then speak it (the user's messages)
  // or announce it to TalkBack (the other person's).
  const deliver = async (message) => {
    const generation = generationRef.current
    const langsNow = langsRef.current
    dispatch({ type: 'add', message })
    let done = message
    if (needsTranslation(message, langsNow) && autoRef.current) {
      const target = langsNow[readerOf(message)]
      if (!canTranslate(message.text, message.lang, target)) {
        done = { ...message, translationState: 'unavailable' }
      } else {
        update(message.id, { translationState: 'pending' })
        try {
          const tr = await translate(message.text, message.lang, target, {
            onWaking: () => update(message.id, { translationState: 'waking' }),
          })
          done = { ...message, translation: { ...tr, lang: target }, translationState: 'done' }
        } catch {
          done = { ...message, translationState: 'failed' }
        }
      }
      update(message.id, { translation: done.translation, translationState: done.translationState })
    }
    if (generation !== generationRef.current) return
    if (message.from === 'me') speakOut(done)
    else {
      // "Other person: …" in the user's language; a message still in the other language is read alone,
      // in its own voice (one announcement can only have one language)
      const shown = shownTo(done, 'me', langsRef.current)
      if (shown.lang === langsRef.current.me) announce(fmt(t.conversation.newMessage, { who: t.conversation.otherPerson, text: shown.text }))
      else announce(shown.text, shown.lang)
    }
  }

  const speakOut = (message) => {
    if (!isSpeechSupported()) return announce(t.talk.noSpeech)
    // Don't let the microphone write down our own voice
    if (recRef.current) { abortedRef.current = true; recRef.current.abort() }
    const { text: spoken, lang: voiceLang } = speechFor(message, langsRef.current)
    speak(spoken, voiceLang, voicesRef.current, { onStart: () => announce(t.talk.speaking) })
  }

  const sendText = () => {
    const typed = text.trim()
    if (!typed) return announce(t.talk.emptyText)
    deliver(createMessage('me', typed, textLang(typed, lang)))
    setText('')
  }
  const sendPhrase = (p) => deliver(createMessage('me', phraseText(p), lang, { say: phraseSay(p) }))

  // The other person: one utterance per tap. The session ends by itself at the first pause.
  const startListening = () => {
    if (recRef.current) return
    stopSpeaking()
    setRecError(null)
    setInterim('')
    finalsRef.current = []
    lastInterimRef.current = ''
    heardNothingRef.current = false
    abortedRef.current = false
    const sessionLang = otherLang
    try {
      recRef.current = startSession(sessionLang, {
        continuous: false,
        onResults: (finals, live) => {
          finalsRef.current = finals
          lastInterimRef.current = live
          setInterim([...finals, live].filter(Boolean).join(' '))
        },
        onError: (code) => {
          if (code === 'no-speech') heardNothingRef.current = true
          else if (FATAL_ERRORS[code]) setRecError(FATAL_ERRORS[code])
        },
        onEnd: () => {
          recRef.current = null
          setListening(false)
          setInterim('')
          if (abortedRef.current) return
          const said = (finalsRef.current.join(' ') || lastInterimRef.current).trim()
          if (said) deliver(createMessage('them', said, sessionLang))
          else if (heardNothingRef.current) setRecError('heardNothing')
        },
      })
      setListening(true)
      announce(them.conversation.listening, otherLang)
    } catch {
      recRef.current = null
      setRecError('error')
    }
  }
  const stopListening = () => recRef.current?.stop() // keeps what was said so far

  const abortListening = () => {
    abortedRef.current = true
    recRef.current?.abort()
    recRef.current = null
    setListening(false)
    setInterim('')
  }

  // Leaving the tab (or the page) turns the microphone off and stops speech.
  useEffect(() => {
    if (!active) { abortListening(); stopSpeaking() }
  }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { abortedRef.current = true; recRef.current?.abort() }, [])

  // Fill the screen when the tab opens, and keep it on (two people reading one phone).
  useEffect(() => {
    if (!active) return
    rootRef.current?.scrollIntoView({ block: 'start' })
    if (!navigator.wakeLock) return
    const lock = () => navigator.wakeLock.request('screen').then((l) => (wakeRef.current = l)).catch(() => {})
    const onVisible = () => document.visibilityState === 'visible' && lock()
    lock()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      wakeRef.current?.release().catch(() => {})
      wakeRef.current = null
    }
  }, [active])

  // On both halves, keep the newest message from the other person (shown big) fully in view: scroll to
  // the end if everything from it down fits, else to its start, so its first words are never cut off.
  useEffect(() => {
    for (const list of [myListRef.current, theirListRef.current]) {
      if (!list) continue
      const latest = list.querySelector('[data-latest]')
      const fits = !latest || list.scrollHeight - latest.offsetTop <= list.clientHeight
      list.scrollTop = fits ? list.scrollHeight : latest.offsetTop
    }
  }, [messages, interim])

  const chooseOtherLang = (k) => {
    setOtherLang(k)
    save(OTHER_LANG_KEY, k)
    announce(DICTS[k].languageChanged, k)
  }
  const toggleAuto = () => {
    setAutoTranslate((v) => { save(AUTO_KEY, !v); return !v })
  }
  const clear = () => {
    generationRef.current++
    stopSpeaking()
    dispatch({ type: 'clear' })
    announce(t.conversation.cleared)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(conversationText(messages, { you: t.conversation.you, other: t.conversation.otherPerson }))
      announce(t.conversation.copied)
    } catch {
      announce(t.conversation.copyFailed)
    }
  }

  const recSupported = isRecognitionSupported()
  const langsDiffer = lang !== otherLang
  const theirError =
    !recSupported
      ? them.listen.unsupported
      : recError === 'heardNothing'
        ? them.conversation.heardNothing
        : recError && fmt(them.listen[recError] ?? them.listen.error, { start: them.conversation.tapToSpeak })
  const [emptyBefore, emptyAfter] = t.conversation.empty.split('{speak}')

  return (
    <section ref={rootRef} aria-labelledby="conversation-heading" className="flex h-dvh flex-col gap-3 py-1">
      <h2 id="conversation-heading" className="sr-only">{t.conversation.heading}</h2>

      {/* Top half, turned to face the other person, in their language */}
      <div
        role="region"
        aria-label={t.conversation.otherSide}
        lang={otherLang}
        className="flex min-h-0 flex-[9] rotate-180 flex-col gap-2 rounded-2xl border-4 border-yellow-300 p-2"
      >
        <History
          viewer="them"
          messages={messages}
          langs={langs}
          dict={them}
          listRef={theirListRef}
          interim={interim}
          interimLang={otherLang}
          empty={<span>{them.conversation.themIntro}</span>}
        />
        {theirError && <p role="alert" className="rounded-xl border-2 border-yellow-300 p-2 text-lg">{theirError}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label={them.conversation.theirLanguage} className="flex items-center gap-2">
            <span className="text-lg">{them.conversation.theirLanguage}:</span>
            {LANG_KEYS.map((k) => (
              <button
                key={k}
                lang={k}
                onClick={() => chooseOtherLang(k)}
                disabled={listening}
                aria-pressed={otherLang === k}
                className={`min-h-12 min-w-12 rounded-xl border-2 px-3 text-lg font-bold disabled:opacity-40 ${
                  otherLang === k ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-white bg-black text-white'
                }`}
              >
                {DICTS[k].languageName}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={listening ? stopListening : startListening}
          disabled={!recSupported}
          aria-pressed={listening}
          className={`${btn} min-h-20 text-2xl ${listening ? 'border-red-400 bg-red-400 text-black' : 'border-yellow-300 bg-yellow-300 text-black'}`}
        >
          <span aria-hidden="true">{listening ? '■ ' : '🎤 '}</span>
          {listening ? `${them.conversation.listening} · ${them.conversation.stop}` : them.conversation.tapToSpeak}
        </button>
      </div>

      {/* Bottom half: the user */}
      <div role="region" aria-label={t.conversation.mySide} className="flex min-h-0 flex-[11] flex-col gap-2 rounded-2xl border-4 border-white p-2">
        <History
          viewer="me"
          messages={messages}
          langs={langs}
          dict={t}
          listRef={myListRef}
          interim={interim}
          interimLang={otherLang}
          empty={
            <span>
              {emptyBefore}
              <span lang={otherLang}>{them.conversation.tapToSpeak}</span>
              {emptyAfter}
            </span>
          }
        />

        <div className="flex gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText() } }}
            aria-label={t.conversation.inputLabel}
            aria-describedby="conversation-send-hint"
            placeholder={t.conversation.placeholder}
            lang={textLang(text, lang)}
            rows={1}
            className="min-h-14 w-full resize-none rounded-2xl border-4 border-white bg-black p-3 text-2xl text-white placeholder:text-gray-400"
          />
          <button onClick={sendText} disabled={!text.trim()} className={`${btn} shrink-0 border-yellow-300 bg-yellow-300 text-black`}>
            <span aria-hidden="true">🔊 </span>{t.conversation.send}
          </button>
        </div>
        <p id="conversation-send-hint" className="sr-only">{t.conversation.sendHint}</p>

        <div role="group" aria-label={t.conversation.phrasesLabel} className="flex shrink-0 gap-2 overflow-x-auto pb-1">
          {Object.entries(t.phrases).map(([id, p]) => (
            <button key={id} onClick={() => sendPhrase(p)} className="min-h-12 shrink-0 whitespace-nowrap rounded-xl border-2 border-white bg-black px-3 text-lg font-semibold text-white">
              {phraseText(p)}
            </button>
          ))}
        </div>

        {/* One compact row; the spoken labels include the visible text */}
        <div className="flex shrink-0 gap-2">
          {langsDiffer && (
            <button
              onClick={toggleAuto}
              aria-pressed={autoTranslate}
              aria-label={t.conversation.autoTranslateLabel}
              className={`min-h-12 grow rounded-xl border-2 px-2 text-lg font-bold ${autoTranslate ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-white bg-black text-white'}`}
            >
              <span aria-hidden="true">{autoTranslate ? '✓ ' : '🌐 '}</span>{t.conversation.autoTranslate}
            </button>
          )}
          <button onClick={copy} disabled={!messages.length} aria-label={t.conversation.copyLabel} className="min-h-12 grow rounded-xl border-2 border-white bg-black px-2 text-lg font-bold text-white disabled:opacity-40">
            {t.conversation.copy}
          </button>
          <button onClick={clear} disabled={!messages.length} aria-label={t.conversation.clearLabel} className="min-h-12 grow rounded-xl border-2 border-white bg-black px-2 text-lg font-bold text-white disabled:opacity-40">
            {t.conversation.clear}
          </button>
        </div>
      </div>
    </section>
  )
}

// The messages as one side sees them, newest at the bottom. The newest message from the other person
// is shown biggest: that's what this side needs to read now.
function History({ viewer, messages, langs, dict, listRef, interim, interimLang, empty }) {
  const c = dict.conversation
  const lastIncoming = messages.findLast((m) => m.from !== viewer)
  return (
    <ol ref={listRef} aria-label={c.historyLabel} className="relative flex min-h-32 flex-1 flex-col gap-2 overflow-y-auto">
      {messages.length === 0 && !interim && <li className="text-xl text-gray-200">{empty}</li>}
      {messages.map((m) => {
        const s = shownTo(m, viewer, langs)
        const mine = m.from === viewer
        const big = m.id === lastIncoming?.id
        const waiting = s.untranslated && readerOf(m) === viewer && (m.translationState === 'pending' || m.translationState === 'waking')
        const failed = s.untranslated && readerOf(m) === viewer && (m.translationState === 'unavailable' || m.translationState === 'failed')
        return (
          <li
            key={m.id}
            data-latest={big || undefined}
            className={`max-w-[92%] rounded-2xl border-2 px-3 py-2 ${mine ? 'self-end border-gray-500 bg-gray-900' : 'self-start border-yellow-300 bg-black'}`}
          >
            <p className="text-base font-semibold text-gray-300">{mine ? c.you : c.otherPerson}</p>
            <p lang={s.lang} className={big ? 'text-3xl font-bold leading-tight text-yellow-300' : 'text-2xl leading-snug text-white'}>
              {s.text}
            </p>
            {s.original && (
              <p className="text-lg text-gray-300">
                {c.original}: <span lang={m.lang}>{s.original}</span>
              </p>
            )}
            {waiting && <p className="text-lg text-gray-300">{c.translating}</p>}
            {failed && (
              <p className="text-lg text-gray-300">
                {m.translationState === 'unavailable' ? c.notTranslatedNoServer : c.notTranslated}
              </p>
            )}
          </li>
        )
      })}
      {interim && (
        <li className="max-w-[92%] self-start rounded-2xl border-2 border-dashed border-gray-400 px-3 py-2">
          <p lang={interimLang} className="text-3xl italic text-gray-200">{interim}</p>
        </li>
      )}
    </ol>
  )
}
