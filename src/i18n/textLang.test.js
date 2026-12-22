import { describe, expect, it } from 'vitest'
import { textLang } from './index'

describe('textLang', () => {
  it('returns the fallback for empty or blank text', () => {
    expect(textLang('', 'hi')).toBe('hi')
    expect(textLang('   ', 'en')).toBe('en')
    expect(textLang(undefined, 'en')).toBe('en')
  })

  it('returns the fallback when there are no letters at all', () => {
    expect(textLang('112', 'hi')).toBe('hi')
    expect(textLang('10:30 — ₹50!', 'en')).toBe('en')
  })

  it('detects English and Hindi', () => {
    expect(textLang('Please help me', 'hi')).toBe('en')
    expect(textLang('कृपया मेरी मदद कीजिए', 'en')).toBe('hi')
  })

  it('treats Devanagari digits as Hindi (an English voice cannot read them)', () => {
    expect(textLang('११२', 'en')).toBe('hi')
  })

  it('goes by the majority script in mixed text', () => {
    expect(textLang('मुझे doctor चाहिए', 'en')).toBe('hi') // 10 Devanagari vs 6 Latin
    expect(textLang('Please bring the दवा now', 'hi')).toBe('en')
  })

  it('is not switched by a stray misread Devanagari mark in English OCR text', () => {
    expect(textLang('Take one tablet ि twice daily', 'hi')).toBe('en')
  })

  it('picks Hindi on a tie', () => {
    expect(textLang('ab कख', 'en')).toBe('hi')
  })
})
