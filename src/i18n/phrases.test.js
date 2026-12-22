import { describe, expect, it } from 'vitest'
import en from './en'
import hi from './hi'
import { findPhraseTranslation, phraseSay, phraseText } from './index'

describe('findPhraseTranslation', () => {
  const ids = Object.keys(en.phrases)

  it.each(ids)('translates the quick phrase "%s" both ways from en.js / hi.js', (id) => {
    expect(findPhraseTranslation(phraseText(en.phrases[id]), 'en', 'hi')).toEqual({ text: phraseText(hi.phrases[id]), say: phraseSay(hi.phrases[id]) })
    expect(findPhraseTranslation(phraseText(hi.phrases[id]), 'hi', 'en')).toEqual({ text: phraseText(en.phrases[id]), say: phraseSay(en.phrases[id]) })
  })

  it('keeps the spoken form, so 112 is said digit by digit', () => {
    expect(findPhraseTranslation('Emergency! Please call 112', 'en', 'hi')).toEqual({
      text: 'आपातकाल! कृपया 112 पर फ़ोन कीजिए',
      say: 'आपातकाल! कृपया एक एक दो पर फ़ोन कीजिए',
    })
  })

  it('ignores surrounding and repeated spaces', () => {
    expect(findPhraseTranslation('  Please   help me \n', 'en', 'hi')?.text).toBe('कृपया मेरी मदद कीजिए')
  })

  it('only matches the whole phrase exactly', () => {
    expect(findPhraseTranslation('Please help me now', 'en', 'hi')).toBeNull()
    expect(findPhraseTranslation('Hello there', 'en', 'hi')).toBeNull()
    expect(findPhraseTranslation('please help me', 'en', 'hi')).toBeNull() // case matters: "exactly matches"
    expect(findPhraseTranslation('', 'en', 'hi')).toBeNull()
  })

  it('looks in the source language only', () => {
    expect(findPhraseTranslation('नमस्ते', 'en', 'hi')).toBeNull()
  })
})
