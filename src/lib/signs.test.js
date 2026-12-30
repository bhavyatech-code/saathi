import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SIGNS, SIGN_CATEGORIES, coverage, normaliseWord, signLabel, toSigns, words } from './signs.js'

const show = (text) => toSigns(text).map((s) => (s.sign ? `[${s.sign}]` : s.text)).join(' ')

describe('words', () => {
  it('splits on spaces and punctuation, keeping hyphens and apostrophes inside words', () => {
    expect(words('Good morning! How are you? T-shirt, teacher’s')).toEqual(['Good', 'morning', 'How', 'are', 'you', 'T-shirt', 'teacher’s'])
    expect(words('नमस्ते, आप कैसे हैं? मुझे डॉक्टर चाहिए।')).toEqual(['नमस्ते', 'आप', 'कैसे', 'हैं', 'मुझे', 'डॉक्टर', 'चाहिए'])
    expect(words('  ')).toEqual([])
  })
  it('folds case, nukta and chandrabindu so either spelling matches', () => {
    expect(normaliseWord('DOCTOR')).toBe('doctor')
    expect(normaliseWord('बाज़ार')).toBe(normaliseWord('बाजार'))
    expect(normaliseWord('माँ')).toBe(normaliseWord('मां'))
  })
})

describe('toSigns', () => {
  it('signs English words and keeps the rest as text', () => {
    expect(show('I need a doctor, my mother is sick')).toBe('[i] need a [doctor] my [mother] is [sick]')
  })
  it('signs Hindi words', () => {
    expect(show('मुझे डॉक्टर चाहिए, मेरी माँ बीमार है')).toBe('[i] [doctor] चाहिए मेरी [mother] [sick] है')
    expect(show('बाजार')).toBe('[market]') // without the nukta too
  })
  it('matches the longest phrase first', () => {
    expect(show('Good morning! How are you?')).toBe('[good-morning] [how-are-you]')
    expect(show('Thank you')).toBe('[thank-you]')
    expect(show('Where is the train station')).toBe('Where is the [train-station]')
    expect(show('the train is late')).toBe('the [train] is late')
    expect(show('नमस्ते, आप कैसे हैं?')).toBe('[hello] [how-are-you]')
    expect(show('आप लोग')).toBe('[you-plural]')
  })
  it('finds plain English plurals and possessives', () => {
    expect(show('tickets buses cities teacher’s')).toBe('[train-ticket] [bus] [city] [teacher]')
    expect(show('glass')).toBe('glass') // "ss" is not a plural
  })
  it('never signs words with two meanings that need different signs', () => {
    for (const w of ['fall', 'flat', 'light', 'second', 'sign', 'race', 'mean', 'watch', 'present', 'work', 'tablet', 'कल', 'वह', 'वो', 'काम', 'पता']) {
      expect(toSigns(w), w).toEqual([{ text: w, sign: null }])
    }
    expect(show('autumn')).toBe('[fall]') // the season still has its sign
  })
  it('returns an empty list for empty text', () => {
    expect(toSigns('')).toEqual([])
    expect(toSigns('!!')).toEqual([])
  })
})

describe('coverage', () => {
  it('counts the words that have a sign', () => {
    expect(coverage(toSigns('I need a doctor'))).toEqual({ signed: 2, total: 4 })
    expect(coverage([])).toEqual({ signed: 0, total: 0 })
  })
})

describe('the sign table', () => {
  it('uses only known categories, and every category has signs', () => {
    const cats = new Set(Object.values(SIGNS).map((s) => s.category))
    expect([...cats].sort()).toEqual([...SIGN_CATEGORIES].sort())
  })
  it('lists every word under one sign only (the module throws otherwise) and has no empty English list', () => {
    for (const s of Object.values(SIGNS)) expect(s.en.length, s.id).toBeGreaterThan(0)
  })
  it('keeps Hindi words in Devanagari', () => {
    for (const s of Object.values(SIGNS)) for (const w of [...s.hi, s.hiLabel ?? '']) expect(w, s.id).toMatch(/^[\u0900-\u097F\s()-]*$/)
  })
  it('labels a sign in the app language, falling back to English', () => {
    expect(signLabel('doctor', 'hi')).toEqual({ text: 'डॉक्टर', lang: 'hi' })
    expect(signLabel('i', 'en')).toEqual({ text: 'I', lang: 'en' })
    expect(signLabel('good-afternoon', 'hi')).toEqual({ text: 'शुभ दोपहर', lang: 'hi' })
    expect(signLabel('he', 'hi')).toEqual({ text: 'वह (पुरुष)', lang: 'hi' }) // a label only: "वह" is never matched
    expect(show('वह')).toBe('वह')
    expect(signLabel('he', 'en')).toEqual({ text: 'He', lang: 'en' })
  })
  it('has a clip for every sign, and no clip without a sign', () => {
    const dir = fileURLToPath(new URL('../../public/signs/', import.meta.url))
    expect(existsSync(dir)).toBe(true)
    const clips = readdirSync(dir).filter((f) => f.endsWith('.mp4')).map((f) => f.slice(0, -4)).sort()
    expect(clips).toEqual(Object.keys(SIGNS).sort())
  })
})
