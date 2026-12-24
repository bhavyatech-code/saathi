import { describe, expect, it } from 'vitest'
import {
  conversationReducer,
  conversationText,
  createMessage,
  formatTime,
  needsTranslation,
  readerOf,
  shownTo,
  speechFor,
} from './conversation.js'

const at = (h, m) => new Date(2026, 11, 24, h, m)
const same = { me: 'hi', them: 'hi' }
const mixed = { me: 'hi', them: 'en' }

describe('createMessage', () => {
  it('trims text and speaks the text unless told otherwise', () => {
    const m = createMessage('me', '  मुझे पानी चाहिए ', 'hi', { time: at(10, 5) })
    expect(m).toMatchObject({ from: 'me', text: 'मुझे पानी चाहिए', say: 'मुझे पानी चाहिए', lang: 'hi', translation: null, translationState: 'none' })
  })
  it('keeps a separate spoken form (quick phrases with numbers)', () => {
    const m = createMessage('me', 'Emergency! Please call 112', 'en', { say: 'Emergency! Please call 1 1 2' })
    expect(m.say).toBe('Emergency! Please call 1 1 2')
  })
  it('gives every message its own id', () => {
    expect(createMessage('me', 'a', 'en').id).not.toBe(createMessage('me', 'a', 'en').id)
  })
})

describe('who reads what', () => {
  it('a message is read by the other side', () => {
    expect(readerOf({ from: 'me' })).toBe('them')
    expect(readerOf({ from: 'them' })).toBe('me')
  })
  it('needs a translation only when the reader uses another language', () => {
    expect(needsTranslation(createMessage('me', 'पानी', 'hi'), same)).toBe(false)
    expect(needsTranslation(createMessage('me', 'पानी', 'hi'), mixed)).toBe(true)
    expect(needsTranslation(createMessage('them', 'Sit here', 'en'), mixed)).toBe(true)
    // English typed by a Hindi user, read by an English speaker: no translation needed
    expect(needsTranslation(createMessage('me', 'OK', 'en'), mixed)).toBe(false)
  })
})

describe('shownTo', () => {
  const msg = { ...createMessage('them', 'Please sit here', 'en'), translation: { text: 'कृपया यहाँ बैठिए', say: 'कृपया यहाँ बैठिए', lang: 'hi', from: 'server' } }
  it('shows the translation to the side that needs it, with the original underneath', () => {
    expect(shownTo(msg, 'me', mixed)).toEqual({ text: 'कृपया यहाँ बैठिए', lang: 'hi', original: 'Please sit here', untranslated: false })
  })
  it('shows the original to the side that wrote or said it', () => {
    expect(shownTo(msg, 'them', mixed)).toEqual({ text: 'Please sit here', lang: 'en', original: null, untranslated: false })
  })
  it('marks a message not translated (yet) and shows the original', () => {
    const plain = createMessage('them', 'Please sit here', 'en')
    expect(shownTo(plain, 'me', mixed)).toEqual({ text: 'Please sit here', lang: 'en', original: null, untranslated: true })
  })
  it('ignores a translation into a language the viewer no longer uses', () => {
    expect(shownTo(msg, 'me', { me: 'en', them: 'en' }).text).toBe('Please sit here')
  })
})

describe('speechFor (what the hearing person hears)', () => {
  it('speaks the translation in the listener’s language when there is one', () => {
    const m = { ...createMessage('me', 'आपातकाल! कृपया 112 पर फ़ोन कीजिए', 'hi'), translation: { text: 'Emergency! Please call 112', say: 'Emergency! Please call 1 1 2', lang: 'en', from: 'phrase' } }
    expect(speechFor(m, mixed)).toEqual({ text: 'Emergency! Please call 1 1 2', lang: 'en' })
  })
  it('speaks the original (in its own voice) when no translation is needed or there is none', () => {
    const m = createMessage('me', 'मुझे डॉक्टर चाहिए', 'hi')
    expect(speechFor(m, same)).toEqual({ text: 'मुझे डॉक्टर चाहिए', lang: 'hi' })
    expect(speechFor(m, mixed)).toEqual({ text: 'मुझे डॉक्टर चाहिए', lang: 'hi' })
  })
})

describe('conversationReducer', () => {
  it('adds, updates one message, and clears', () => {
    const a = createMessage('me', 'Hello', 'en')
    const b = createMessage('them', 'Hi', 'en')
    let s = conversationReducer([], { type: 'add', message: a })
    s = conversationReducer(s, { type: 'add', message: b })
    s = conversationReducer(s, { type: 'update', id: a.id, changes: { translationState: 'pending' } })
    expect(s.map((m) => [m.text, m.translationState])).toEqual([['Hello', 'pending'], ['Hi', 'none']])
    expect(s[1]).toBe(b) // untouched messages keep their identity
    expect(conversationReducer(s, { type: 'clear' })).toEqual([])
    expect(conversationReducer(s, { type: 'unknown' })).toBe(s)
  })
})

describe('conversationText (Copy)', () => {
  it('lists messages with time, speaker and any translation', () => {
    const a = { ...createMessage('me', 'मुझे पानी चाहिए', 'hi', { time: at(9, 5) }), translation: { text: 'I need water', lang: 'en' } }
    const b = createMessage('them', 'Here you go', 'en', { time: at(9, 6) })
    expect(conversationText([a, b], { you: 'आप', other: 'सामने वाले' })).toBe(
      '09:05 आप: मुझे पानी चाहिए\n      (I need water)\n09:06 सामने वाले: Here you go',
    )
  })
  it('is empty for no messages', () => {
    expect(conversationText([], { you: 'You', other: 'Other' })).toBe('')
  })
  it('formats times with two digits', () => {
    expect(formatTime(at(7, 3))).toBe('07:03')
  })
})
