import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { START_TIMEOUT_MS, langMatches, loadVoices, normaliseLang, pickVoice, speak, stopSpeaking } from './speech.js'

const voice = (name, lang, { local = true, isDefault = false } = {}) =>
  ({ name, lang, voiceURI: name, localService: local, default: isDefault })

describe('normaliseLang / langMatches', () => {
  it('treats hi-IN, hi_IN, HI-in and hi as the same family', () => {
    expect(['hi-IN', 'hi_IN', 'HI-in', ' hi_in '].map(normaliseLang)).toEqual(['hi-in', 'hi-in', 'hi-in', 'hi-in'])
    for (const tag of ['hi-IN', 'hi_IN', 'HI-IN', 'hi', 'HI', 'hi-Deva-IN']) expect(langMatches(tag, 'hi')).toBe(true)
    for (const tag of ['hi-IN', 'hi_IN', 'hi_in']) expect(langMatches(tag, 'hi-IN')).toBe(true)
  })
  it('does not match other languages that start with the same letters', () => {
    expect(langMatches('hil-PH', 'hi')).toBe(false) // Hiligaynon
    expect(langMatches('en-IN', 'hi')).toBe(false)
    expect(langMatches('hi', 'hi-IN')).toBe(false) // plain "hi" is found by the "hi" fallback instead
    expect(langMatches(undefined, 'hi')).toBe(false)
    expect(langMatches('', '')).toBe(false)
  })
})

describe('pickVoice', () => {
  it('finds a Hindi voice whatever the tag looks like', () => {
    expect(pickVoice([voice('en', 'en-US'), voice('Android Hindi', 'hi_IN')], 'hi').name).toBe('Android Hindi')
    expect(pickVoice([voice('Lower', 'hi_in')], 'hi').name).toBe('Lower')
    expect(pickVoice([voice('Bare', 'HI')], 'hi').name).toBe('Bare')
  })
  it('uses an online (network) Hindi voice when no local one exists', () => {
    const v = pickVoice([voice('English local', 'en-IN'), voice('Google हिन्दी', 'hi-IN', { local: false })], 'hi')
    expect(v.name).toBe('Google हिन्दी')
  })
  it('prefers a local voice over an online one of the same language', () => {
    const v = pickVoice([voice('Online', 'hi-IN', { local: false }), voice('Local', 'hi-IN')], 'hi')
    expect(v.name).toBe('Local')
  })
  it('then the default voice, among online matches', () => {
    const v = pickVoice([voice('A', 'hi-IN', { local: false }), voice('B', 'hi-IN', { local: false, isDefault: true })], 'hi')
    expect(v.name).toBe('B')
  })
  it('follows the fallback order before local-first (en-IN online beats en-US local)', () => {
    const v = pickVoice([voice('US local', 'en-US'), voice('India online', 'en_IN', { local: false })], 'en')
    expect(v.name).toBe('India online')
  })
  it('returns null when nothing matches, or with no voices', () => {
    expect(pickVoice([voice('en', 'en-US'), voice('hil', 'hil-PH')], 'hi')).toBeNull()
    expect(pickVoice([], 'hi')).toBeNull()
    expect(pickVoice(undefined, 'hi')).toBeNull()
  })
})

// ---- A fake speechSynthesis: records utterances; the test decides when speech starts or fails.
function fakeSynth(initialVoices = []) {
  const listeners = new Set()
  const synth = {
    voices: initialVoices,
    spoken: [],
    cancels: 0,
    getVoices: () => synth.voices,
    speak: (u) => synth.spoken.push(u),
    cancel: () => { synth.cancels++ },
    resume: () => {},
    addEventListener: (type, fn) => type === 'voiceschanged' && listeners.add(fn),
    removeEventListener: (type, fn) => listeners.delete(fn),
    loadVoices(v) { synth.voices = v; [...listeners].forEach((fn) => fn()) },
    listenerCount: () => listeners.size,
  }
  return synth
}

class FakeUtterance {
  constructor(text) { this.text = text; this.lang = ''; if (!('voice' in this)) this.voice = null }
}

let synth
beforeEach(() => {
  vi.useFakeTimers()
  synth = fakeSynth()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
})
afterEach(() => {
  stopSpeaking()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('loadVoices', () => {
  it('returns voices at once when the browser already has them', async () => {
    synth.voices = [voice('a', 'hi-IN')]
    await expect(loadVoices()).resolves.toHaveLength(1)
  })
  it('waits for a late voiceschanged event', async () => {
    const p = loadVoices()
    setTimeout(() => synth.loadVoices([voice('late', 'hi_IN')]), 500)
    await vi.advanceTimersByTimeAsync(500)
    expect((await p)[0].name).toBe('late')
    expect(synth.listenerCount()).toBe(0) // cleaned up
  })
  it('retries once when the first wait brings no voices', async () => {
    const p = loadVoices({ wait: 1000 })
    await vi.advanceTimersByTimeAsync(1000) // first wait: nothing
    synth.voices = [voice('slow', 'hi-IN')] // arrive without an event
    await vi.advanceTimersByTimeAsync(1000) // retry
    expect((await p)[0].name).toBe('slow')
  })
  it('gives up with an empty list after one retry', async () => {
    const p = loadVoices({ wait: 1000 })
    await vi.advanceTimersByTimeAsync(2000)
    await expect(p).resolves.toEqual([])
  })
})

describe('speak', () => {
  it('speaks Hindi with lang hi-IN and no voice when no Hindi voice exists', () => {
    synth.voices = [voice('English', 'en-US')]
    speak('नमस्ते', 'hi', synth.voices)
    expect(synth.spoken).toHaveLength(1)
    expect(synth.spoken[0]).toMatchObject({ text: 'नमस्ते', lang: 'hi-IN', voice: null })
  })
  it('uses an online Hindi voice when it is the only Hindi one', () => {
    synth.voices = [voice('English', 'en-IN'), voice('Google हिन्दी', 'hi-IN', { local: false })]
    speak('नमस्ते', 'hi', [])
    expect(synth.spoken[0].voice.name).toBe('Google हिन्दी')
    expect(synth.spoken[0].lang).toBe('hi-IN')
  })
  it('prefers the live voice list over a stale one passed in', () => {
    synth.voices = [voice('Live Hindi', 'hi_IN')]
    speak('नमस्ते', 'hi', [voice('Old English', 'en-US')])
    expect(synth.spoken[0].voice.name).toBe('Live Hindi')
  })
  it('waits for voices when the browser has none yet, then speaks', async () => {
    speak('नमस्ते', 'hi', [])
    expect(synth.spoken).toHaveLength(0)
    synth.loadVoices([voice('Hindi', 'hi-IN')])
    await vi.advanceTimersByTimeAsync(0)
    expect(synth.spoken[0].voice.name).toBe('Hindi')
  })
  it('still speaks (without a voice) if no voices ever arrive', async () => {
    speak('नमस्ते', 'hi', [])
    await vi.advanceTimersByTimeAsync(1500)
    expect(synth.spoken[0]).toMatchObject({ lang: 'hi-IN', voice: null })
  })
  it('does not speak late if stopped while waiting for voices', async () => {
    speak('नमस्ते', 'hi', [])
    stopSpeaking()
    await vi.advanceTimersByTimeAsync(1500)
    expect(synth.spoken).toHaveLength(0)
  })
  it('retries once without a voice when the chosen voice errors', () => {
    synth.voices = [voice('Broken Hindi', 'hi-IN')]
    const onEnd = vi.fn()
    speak('नमस्ते', 'hi', [], { onEnd })
    synth.spoken[0].onerror({ error: 'synthesis-failed' })
    expect(synth.spoken).toHaveLength(2)
    expect(synth.spoken[1]).toMatchObject({ lang: 'hi-IN', voice: null })
    expect(onEnd).not.toHaveBeenCalled() // the retry is still to speak
    synth.spoken[1].onerror({ error: 'synthesis-failed' }) // no third try
    expect(synth.spoken).toHaveLength(2)
    expect(onEnd).toHaveBeenCalledTimes(1)
  })
  it('retries once without a voice when speech silently never starts', () => {
    synth.voices = [voice('Silent Hindi', 'hi-IN')]
    speak('नमस्ते', 'hi', [])
    vi.advanceTimersByTime(START_TIMEOUT_MS)
    expect(synth.spoken).toHaveLength(2)
    expect(synth.spoken[1].voice).toBeNull()
    vi.advanceTimersByTime(START_TIMEOUT_MS * 2)
    expect(synth.spoken).toHaveLength(2)
  })
  it('does not retry once speech has started', () => {
    synth.voices = [voice('Hindi', 'hi-IN')]
    const onStart = vi.fn()
    speak('नमस्ते', 'hi', [], { onStart })
    synth.spoken[0].onstart()
    vi.advanceTimersByTime(START_TIMEOUT_MS)
    expect(synth.spoken).toHaveLength(1)
    expect(onStart).toHaveBeenCalledTimes(1)
  })
  it('does not retry when stopped (interrupted), and ends', () => {
    synth.voices = [voice('Hindi', 'hi-IN')]
    const onEnd = vi.fn()
    speak('नमस्ते', 'hi', [], { onEnd })
    synth.spoken[0].onerror({ error: 'interrupted' })
    expect(synth.spoken).toHaveLength(1)
    expect(onEnd).toHaveBeenCalledTimes(1)
  })
  it('a newer speak() cancels the older one’s retry', () => {
    synth.voices = [voice('Hindi', 'hi-IN'), voice('English', 'en-IN')]
    speak('नमस्ते', 'hi', [])
    speak('Hello', 'en', [])
    synth.spoken[1].onstart()
    vi.advanceTimersByTime(START_TIMEOUT_MS)
    expect(synth.spoken.map((u) => u.text)).toEqual(['नमस्ते', 'Hello'])
  })
  it('queued speech (cancel: false) keeps the earlier one, even while waiting for voices', async () => {
    speak('Warning.', 'en', [])
    speak('नमस्ते', 'hi', [], { cancel: false })
    synth.loadVoices([voice('English', 'en-IN'), voice('Hindi', 'hi-IN')])
    await vi.advanceTimersByTimeAsync(0)
    expect(synth.spoken.map((u) => u.text)).toEqual(['Warning.', 'नमस्ते'])
    expect(synth.cancels).toBe(1) // only the first call cancels
  })
  it('still speaks, with lang only, if the browser rejects the voice object', () => {
    class StrictUtterance extends FakeUtterance {
      set voice(v) { if (v) throw new TypeError('Failed to convert value to SpeechSynthesisVoice') }
      get voice() { return null }
    }
    vi.stubGlobal('SpeechSynthesisUtterance', StrictUtterance)
    synth.voices = [voice('Stale Hindi', 'hi-IN')]
    speak('नमस्ते', 'hi', [])
    expect(synth.spoken).toHaveLength(1)
    expect(synth.spoken[0]).toMatchObject({ lang: 'hi-IN', voice: null })
  })
  it('splits long text into sentences, each with the language set', () => {
    synth.voices = [voice('English', 'en-IN')]
    speak('One. Two! Three?', 'en', [])
    expect(synth.spoken.map((u) => [u.text, u.lang])).toEqual([['One.', 'en-IN'], ['Two!', 'en-IN'], ['Three?', 'en-IN']])
  })
})
