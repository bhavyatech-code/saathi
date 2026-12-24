// Conversation mode's message logic: pure functions, unit-tested.
//
// Two people share one phone. "me" is the Saathi user (deaf or mute, bottom half, language from
// the header switch); "them" is the hearing person (top half, rotated, with their own language).
// A message is shown to each side in that side's language: the original if it's already in that
// language, else its translation once there is one, else the original marked "not translated".

let nextId = 1

/**
 * from: 'me' | 'them'. lang: the language the text is in. say: how to speak it, if different
 * (quick phrases like "Please call 112"). time: a Date (tests pass one).
 */
export function createMessage(from, text, lang, { say, time = new Date() } = {}) {
  return {
    id: nextId++,
    from,
    text: text.trim(),
    say: (say ?? text).trim(),
    lang,
    time,
    translation: null, // { text, say, lang, from: 'phrase' | 'server' }
    translationState: 'none', // none | pending | waking | done | unavailable | failed
  }
}

/** The side that reads a message: the other person. */
export const readerOf = (message) => (message.from === 'me' ? 'them' : 'me')

/** Does the reader of this message need a translation? langs: { me: 'hi' | 'en', them: 'hi' | 'en' } */
export const needsTranslation = (message, langs) => message.lang !== langs[readerOf(message)]

/**
 * What `viewer` ('me' | 'them') sees for a message: { text, lang, original, untranslated }.
 * `original` is the untranslated text when a translation is shown (shown smaller underneath).
 */
export function shownTo(message, viewer, langs) {
  const want = langs[viewer]
  if (message.lang === want) return { text: message.text, lang: message.lang, original: null, untranslated: false }
  const tr = message.translation
  if (tr && tr.lang === want) return { text: tr.text, lang: tr.lang, original: message.text, untranslated: false }
  return { text: message.text, lang: message.lang, original: null, untranslated: true }
}

/** What to say aloud for a message the user sent: the translation if the listener needs one and it exists. */
export function speechFor(message, langs) {
  const tr = message.translation
  if (needsTranslation(message, langs) && tr && tr.lang === langs.them) return { text: tr.say ?? tr.text, lang: tr.lang }
  return { text: message.say, lang: message.lang }
}

export function conversationReducer(messages, action) {
  switch (action.type) {
    case 'add':
      return [...messages, action.message]
    case 'update':
      return messages.map((m) => (m.id === action.id ? { ...m, ...action.changes } : m))
    case 'clear':
      return []
    default:
      return messages
  }
}

const pad = (n) => String(n).padStart(2, '0')
export const formatTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

/**
 * The conversation as plain text for Copy, from the user's point of view:
 *   10:32 You: I need water
 *         (हिन्दी: मुझे पानी चाहिए)
 * labels: { you, other }. Translations are included when there are any.
 */
export function conversationText(messages, labels) {
  return messages
    .map((m) => {
      const head = `${formatTime(m.time)} ${m.from === 'me' ? labels.you : labels.other}: ${m.text}`
      return m.translation ? `${head}\n      (${m.translation.text})` : head
    })
    .join('\n')
}
