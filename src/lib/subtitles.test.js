import { describe, expect, it } from 'vitest'
import {
  chunkToCues,
  cueAt,
  formatClock,
  formatSrtTime,
  normaliseCues,
  planChunks,
  srtFileName,
  toSrt,
} from './subtitles.js'

const SR = 100 // a low sample rate keeps test arrays small; the logic is the same at 16 kHz

/** Speech-like noise everywhere, with optional quiet gaps [fromS, toS]. */
function audio(seconds, quiet = []) {
  const a = new Float32Array(Math.round(seconds * SR))
  for (let i = 0; i < a.length; i++) a[i] = 0.2 * Math.sin(i * 1.7)
  for (const [from, to] of quiet) a.fill(0, Math.round(from * SR), Math.round(to * SR))
  return a
}

describe('planChunks', () => {
  it('keeps audio of 30 s or less as one chunk', () => {
    expect(planChunks(audio(12), SR)).toEqual([{ start: 0, end: 12, startSample: 0, endSample: 1200, silent: false }])
    expect(planChunks(audio(30), SR)).toHaveLength(1)
  })

  it('cuts long audio at the quietest moment between 20 s and 30 s', () => {
    const chunks = planChunks(audio(70, [[24, 24.5], [51, 51.3]]), SR)
    expect(chunks).toHaveLength(3)
    expect(chunks[0].end).toBeGreaterThanOrEqual(24) // inside the first pause
    expect(chunks[0].end).toBeLessThanOrEqual(24.5)
    expect(chunks[1].end).toBeGreaterThanOrEqual(51) // inside the second pause
    expect(chunks[1].end).toBeLessThanOrEqual(51.3)
    expect(chunks[2].end).toBe(70)
  })

  it('never makes a chunk longer than 30 s, even with no pause', () => {
    const chunks = planChunks(audio(95), SR)
    for (const c of chunks) {
      expect(c.end - c.start).toBeLessThanOrEqual(30)
      expect(c.end - c.start).toBeGreaterThan(0)
    }
    expect(chunks[0].start).toBe(0)
    expect(chunks.at(-1).end).toBe(95)
    chunks.slice(1).forEach((c, i) => expect(c.start).toBe(chunks[i].end)) // no gaps, no overlap
  })

  it('marks silent chunks so they are skipped', () => {
    const chunks = planChunks(audio(65, [[0, 28]]), SR)
    expect(chunks[0].silent).toBe(true)
    expect(chunks.slice(1).every((c) => !c.silent)).toBe(true)
  })

  it('handles empty audio', () => {
    expect(planChunks(new Float32Array(0), SR)).toEqual([])
  })
})

describe('chunkToCues', () => {
  it('offsets Whisper timestamps by the chunk start', () => {
    const segs = [
      { text: ' Hello there.', timestamp: [0, 2.4] },
      { text: ' How are you?', timestamp: [2.4, 4] },
    ]
    expect(chunkToCues(segs, 30, 55)).toEqual([
      { start: 30, end: 32.4, text: 'Hello there.' },
      { start: 32.4, end: 34, text: 'How are you?' },
    ])
  })

  it('ends an unfinished last segment at the chunk end, and clamps times into the chunk', () => {
    const segs = [
      { text: 'मैं ठीक हूँ', timestamp: [1, null] },
      { text: 'बाहर', timestamp: [-1, 40] },
    ]
    expect(chunkToCues(segs, 10, 30)).toEqual([
      { start: 11, end: 30, text: 'मैं ठीक हूँ' },
      { start: 10, end: 30, text: 'बाहर' },
    ])
  })

  it('drops empty segments and tidies spaces', () => {
    const segs = [
      { text: '   ', timestamp: [0, 1] },
      { text: ' two\n  words ', timestamp: [1, 2] },
    ]
    expect(chunkToCues(segs, 0, 5)).toEqual([{ start: 1, end: 2, text: 'two words' }])
  })
})

describe('normaliseCues', () => {
  it('sorts cues and removes overlaps', () => {
    const cues = normaliseCues([
      { start: 5, end: 9, text: 'b' },
      { start: 0, end: 6, text: 'a' },
    ])
    expect(cues).toEqual([
      { start: 0, end: 5, text: 'a' },
      { start: 5, end: 9, text: 'b' },
    ])
  })

  it('keeps very short cues on screen for half a second when there is room', () => {
    const cues = normaliseCues([
      { start: 1, end: 1, text: 'Hi' },
      { start: 1.2, end: 2, text: 'there' },
      { start: 5, end: 5.1, text: 'Yes' },
    ])
    expect(cues.map((c) => [c.start, c.end])).toEqual([
      [1, 1.2], // next cue starts at 1.2, so no room for 0.5 s
      [1.2, 2],
      [5, 5.5],
    ])
  })

  it('drops cues whose text was erased', () => {
    expect(normaliseCues([{ start: 0, end: 1, text: '  ' }])).toEqual([])
  })
})

describe('cueAt', () => {
  const cues = [
    { start: 0, end: 2, text: 'a' },
    { start: 3, end: 5, text: 'b' },
    { start: 5, end: 8, text: 'c' },
  ]
  it('finds the cue on screen at a time', () => {
    expect(cueAt(cues, 0)).toBe(0)
    expect(cueAt(cues, 1.99)).toBe(0)
    expect(cueAt(cues, 4)).toBe(1)
    expect(cueAt(cues, 5)).toBe(2) // ends are exclusive
  })
  it('returns -1 in gaps, before the first and after the last cue', () => {
    expect(cueAt(cues, 2.5)).toBe(-1)
    expect(cueAt(cues, -1)).toBe(-1)
    expect(cueAt(cues, 8)).toBe(-1)
    expect(cueAt([], 1)).toBe(-1)
  })
})

describe('time formats', () => {
  it('formats SubRip times', () => {
    expect(formatSrtTime(0)).toBe('00:00:00,000')
    expect(formatSrtTime(3723.5)).toBe('01:02:03,500')
    expect(formatSrtTime(59.9996)).toBe('00:01:00,000') // rounds to the nearest millisecond
    expect(formatSrtTime(-2)).toBe('00:00:00,000')
  })
  it('formats clock times for buttons', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(75.9)).toBe('1:15')
    expect(formatClock(3723)).toBe('1:02:03')
  })
})

describe('toSrt', () => {
  it('writes numbered SubRip blocks', () => {
    const srt = toSrt([
      { start: 0, end: 2.5, text: 'Hello' },
      { start: 2.5, end: 61, text: 'नमस्ते, कैसे हैं?' },
    ])
    expect(srt).toBe('1\n00:00:00,000 --> 00:00:02,500\nHello\n\n2\n00:00:02,500 --> 00:01:01,000\nनमस्ते, कैसे हैं?\n')
  })

  it('skips empty cues, renumbers, and removes blank lines inside a cue', () => {
    const srt = toSrt([
      { start: 0, end: 1, text: ' ' },
      { start: 1, end: 2, text: 'one\n\n two ' },
    ])
    expect(srt).toBe('1\n00:00:01,000 --> 00:00:02,000\none\ntwo\n')
  })

  it('can export the translation instead of the original', () => {
    expect(toSrt([{ start: 0, end: 1, text: 'Hello', translation: 'नमस्ते' }], 'translation')).toContain('\nनमस्ते\n')
  })
})

describe('srtFileName', () => {
  it('replaces the extension and adds the language', () => {
    expect(srtFileName('My clip.final.mp4', 'hi')).toBe('My clip.final.hi.srt')
    expect(srtFileName('talk', 'en')).toBe('talk.en.srt')
    expect(srtFileName('', 'en')).toBe('subtitles.en.srt')
  })
})

describe('arabicScriptTokenIds (Hindi in Devanagari, not Urdu script)', async () => {
  const { arabicScriptTokenIds } = await import('./whisperScript.js')
  // Byte-level tokens: "ا" (U+0627) is bytes D8 A7, shown as "Ø§"; "न" (U+0928) is E0 A4 A8, shown as "à¤¨"
  const vocab = new Map([
    ['Ø§', 5],
    ['ĠÙħ', 9], // " م"
    ['Ú©', 7], // "ک"
    ['à¤¨', 3], // Devanagari, kept
    ['Ġhello', 1], // Latin, kept
    ['ÃĺresÃ¼nd', 4], // "Øresünd": Ø as a Latin letter is C3 98, kept
    ['<|hi|>', 50276], // special tokens kept
  ])
  it('picks every token that starts an Arabic-script letter, and nothing else', () => {
    expect(arabicScriptTokenIds(vocab)).toEqual([5, 7, 9])
    expect(arabicScriptTokenIds(Object.fromEntries(vocab))).toEqual([5, 7, 9])
  })
})

describe('model choice and cache check', async () => {
  const { WHISPER_MODELS, modelFor, modelIsCached } = await import('./whisperModels.js')
  it('uses Accurate for Hindi even when Fast is chosen', () => {
    expect(modelFor('fast', 'en')).toBe('fast')
    expect(modelFor('fast', 'hi')).toBe('accurate')
    expect(modelFor('accurate', 'en')).toBe('accurate')
  })
  it('counts a model as downloaded only when all its files are cached at the pinned revision', () => {
    const { id, revision, files } = WHISPER_MODELS.accurate
    const url = (rev, f) => `https://huggingface.co/${id}/resolve/${rev}/${f}`
    expect(modelIsCached('accurate', files.map((f) => url(revision, f)))).toBe(true)
    expect(modelIsCached('accurate', [url(revision, files[0])])).toBe(false)
    expect(modelIsCached('accurate', files.map((f) => url('main', f)))).toBe(false)
  })
})
