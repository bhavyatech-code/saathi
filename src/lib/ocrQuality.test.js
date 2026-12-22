import { describe, expect, it } from 'vitest'
import { assessWords, MIN_WORD_CONFIDENCE, wordProblem, wordsFromBlocks } from './ocrQuality'

// Words that appear on real signs, bills and medicine strips: none may be flagged.
const REAL_WORDS = [
  'CITY', 'PHARMACY', '9', 'AM', 'PM', 'a', 'I', 'mask,', "don't", '10:30', '25°C', '₹50', 'mg',
  'MRP', '500mg', '“Hello”', 'दवाई', 'की', 'है', 'में', 'न', 'मुफ़्त', '९', 'रक्तचाप', '(BP)', 'X-ray',
]

// OCR junk, with the reason each must fail.
const JUNK = [
  ['=“', 'stray symbols'],
  ['eS|', 'stray symbols'],
  ['Tae$', 'stray symbols'],
  ['ba"2', 'stray symbols'],
  ['|||', 'stray symbols'],
  ['~ee', 'stray symbols'],
  ['dwxq', 'no vowels'],
  ['b', 'too short'],
  ['ि', 'too short'], // a vowel mark with no letter
  ['“', 'only symbols'],
  ['हैo', 'mixed scripts'],
]

const words = (spec) => spec.map(([text, confidence]) => ({ text, confidence }))
const confident = (...texts) => texts.map((text) => ({ text, confidence: 95 }))

describe('wordProblem', () => {
  it('has all 26 real words in the list', () => expect(REAL_WORDS).toHaveLength(26))

  it.each(REAL_WORDS)('passes the real word %s', (w) => {
    expect(wordProblem(w)).toBeNull()
  })

  it.each(JUNK)('fails the junk %s (%s)', (w, reason) => {
    expect(wordProblem(w)).toBe(reason)
  })
})

describe('assessWords', () => {
  it('accepts the clean English sign', () => {
    const r = assessWords(confident('CITY', 'PHARMACY', 'Open', '9', 'AM', 'to', '9', 'PM', 'Please', 'wear', 'a', 'mask', 'inside'))
    expect(r).toMatchObject({ dropped: 0, gibberish: false })
    expect(r.failed).toEqual([])
  })

  it('accepts the clean Hindi sign, including a word just above the cut-off', () => {
    const r = assessWords(words([['दवाई', 96], ['की', 96], ['दुकान', 95], ['रक्तचाप', 63], ['मुफ़्त', 96], ['है', 96]]))
    expect(r.gibberish).toBe(false)
  })

  // Real Tesseract output from the blurry test photos
  it('rejects blurry photo 1: 9 of 10 words dropped, one lucky word left', () => {
    const r = assessWords(words([['“erent', 37], ['eee', 36], ['eam', 17], ['=“', 48], ['Take', 59], ['one', 44], ['en', 41], ['Sar', 41], ['ba', 20], ['2S', 28]]))
    expect(r).toMatchObject({ total: 10, dropped: 9, kept: 1, gibberish: true })
    expect(r.failed).toEqual([]) // "Take" itself passes: only the "more than half dropped" rule catches this
  })

  it('rejects faint photo 3: every word dropped', () => {
    const r = assessWords(words([['etl', 32], ['al', 29], ['ee', 32]]))
    expect(r).toMatchObject({ kept: 0, gibberish: true })
  })

  describe('"more than half dropped" rule', () => {
    const mix = (low, high) => [
      ...Array.from({ length: low }, () => ({ text: 'word', confidence: MIN_WORD_CONFIDENCE - 1 })),
      ...Array.from({ length: high }, () => ({ text: 'word', confidence: MIN_WORD_CONFIDENCE })),
    ]
    it('is not triggered when exactly half are dropped', () => expect(assessWords(mix(4, 4)).gibberish).toBe(false))
    it('is triggered when more than half are dropped', () => expect(assessWords(mix(5, 4)).gibberish).toBe(true))
    it('keeps words at exactly the cut-off', () => expect(assessWords(mix(0, 3))).toMatchObject({ kept: 3, dropped: 0 }))
  })

  describe('"more than half fail the checks" rule', () => {
    it('is triggered when 3 of 4 kept words are junk', () => {
      const r = assessWords(confident('Take', '=“', 'dwxq', 'b'))
      expect(r.failed.map((f) => f.problem)).toEqual(['stray symbols', 'no vowels', 'too short'])
      expect(r.gibberish).toBe(true)
    })
    it('is not triggered when exactly half are junk', () => {
      expect(assessWords(confident('Take', 'one', '=“', 'dwxq')).gibberish).toBe(false)
    })
  })

  it('ignores blank words and does not call an empty result gibberish (the app reports "no text" instead)', () => {
    expect(assessWords(confident(' ', ''))).toMatchObject({ total: 0, gibberish: false })
    expect(assessWords([]).gibberish).toBe(false)
  })
})

describe('wordsFromBlocks', () => {
  it('flattens blocks → paragraphs → lines → words', () => {
    const blocks = [{ paragraphs: [{ lines: [{ words: [{ text: 'a' }, { text: 'b' }] }, { words: [{ text: 'c' }] }] }] }]
    expect(wordsFromBlocks(blocks).map((w) => w.text)).toEqual(['a', 'b', 'c'])
  })
  it('handles missing blocks', () => {
    expect(wordsFromBlocks(null)).toEqual([])
    expect(wordsFromBlocks(undefined)).toEqual([])
  })
})
