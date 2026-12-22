// Decides whether OCR output is real text or gibberish. Pure functions, no DOM, so they can be tested directly.
//
// Rule: ignore words Tesseract itself is unsure of (confidence < MIN_WORD_CONFIDENCE), then check the rest.
// The photo "could not be read clearly" if:
//   - more than half of the remaining words fail the checks below (too short, no vowels, stray symbols), or
//   - more than half of all words were ignored as unsure (otherwise one lucky word like "Take" out of ten
//     blurry guesses would pass as "text"), or nothing is left.
// (Low-confidence words are only ignored for this decision; the text shown to the user keeps every word,
// so a dropped "not" can never turn "Do not exceed the dose" into "Do exceed the dose".)

export const MIN_WORD_CONFIDENCE = 50

const EDGE_PUNCT = /^["'“”‘’()[\]{}<>«».,;:!?।॥*\-–—]+|["'“”‘’()[\]{}<>«».,;:!?।॥*\-–—]+$/g
const LATIN = /[A-Za-z]/
const DEVANAGARI = /[\u0900-\u0965\u0970-\u097F]/ // Devanagari letters and marks, not its digits ०–९
const DEV_LETTER = /[\u0904-\u0939\u0958-\u0961\u0972-\u097F]/ // a consonant or full vowel, not just a mark
const DIGIT = /[0-9\u0966-\u096F]/
const ALLOWED_CHARS = /^[A-Za-z\u0900-\u097F0-9'’\-./&°%₹:,+]+$/ // e.g. don't, 10:30, 1,000, 25°C, ₹50, +91
const VOWEL = /[aeiouyAEIOUY]/
// Common vowel-less words on signs, bills and medicine strips
const NO_VOWEL_OK = new Set(['mg', 'ml', 'mcg', 'kg', 'km', 'cm', 'mm', 'hr', 'hrs', 'mr', 'mrs', 'dr', 'st', 'nd', 'rd', 'th', 'pvt', 'ltd', 'rs', 'pcs', 'tbsp', 'tsp'])

// Returns the reason a word fails, or null if it looks like a real word.
export function wordProblem(raw) {
  const w = raw.replace(EDGE_PUNCT, '')
  if (!w) return 'only symbols'
  const latin = LATIN.test(w)
  const dev = DEVANAGARI.test(w)
  const digit = DIGIT.test(w)
  if (latin && dev) return 'mixed scripts'
  if (!ALLOWED_CHARS.test(w)) return 'stray symbols'
  if (!latin && !dev) return digit ? null : 'only symbols'
  if (dev) return DEV_LETTER.test(w) ? null : 'too short' // marks with no letter
  const letters = w.replace(/[^A-Za-z]/g, '')
  if (letters.length < 2 && !digit && !/^[aAI]$/.test(letters)) return 'too short'
  if (!VOWEL.test(letters) && !digit) {
    const abbreviation = letters === letters.toUpperCase() && letters.length <= 5 // PM, MRP, SBI, BP
    if (!abbreviation && !NO_VOWEL_OK.has(letters.toLowerCase())) return 'no vowels'
  }
  return null
}

// words: [{ text, confidence }] from Tesseract (blocks → paragraphs → lines → words).
export function assessWords(words) {
  const all = words.filter((w) => w.text.trim())
  const kept = all.filter((w) => w.confidence >= MIN_WORD_CONFIDENCE)
  const failed = kept.map((w) => ({ text: w.text, problem: wordProblem(w.text) })).filter((f) => f.problem)
  const gibberish = all.length > 0 &&
    (kept.length === 0 || failed.length > kept.length / 2 || all.length - kept.length > all.length / 2)
  return { total: all.length, kept: kept.length, dropped: all.length - kept.length, failed, gibberish }
}

// Flatten Tesseract's block tree into words.
export const wordsFromBlocks = (blocks = []) =>
  (blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)))
