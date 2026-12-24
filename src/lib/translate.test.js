import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const URL = 'https://example-saathi.hf.space'
const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body })

async function load(url = URL) {
  vi.resetModules()
  vi.stubEnv('VITE_TRANSLATE_URL', url)
  return import('./translate')
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('navigator', { onLine: true })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('translateText', () => {
  it('is not offered without VITE_TRANSLATE_URL', async () => {
    const m = await load('')
    expect(m.isTranslateConfigured()).toBe(false)
    await expect(m.translateText('hi', 'en', 'hi')).rejects.toMatchObject({ code: 'notConfigured' })
  })

  it('sends text, source and target and returns the translation', async () => {
    const fetch = vi.fn().mockResolvedValue(json(200, { translation: 'नमस्ते' }))
    vi.stubGlobal('fetch', fetch)
    const m = await load()
    await expect(m.translateText('Hello', 'en', 'hi')).resolves.toBe('नमस्ते')
    expect(fetch).toHaveBeenCalledWith(`${URL}/translate`, expect.objectContaining({ method: 'POST', body: JSON.stringify({ text: 'Hello', source: 'en', target: 'hi' }) }))
  })

  it('says translation needs the internet when offline, without calling the server', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('navigator', { onLine: false })
    const m = await load()
    await expect(m.translateText('Hello', 'en', 'hi')).rejects.toMatchObject({ code: 'offline' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('refuses text over the limit before sending it', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const m = await load()
    await expect(m.translateText('a'.repeat(m.MAX_TRANSLATE_CHARS + 1), 'en', 'hi')).rejects.toMatchObject({ code: 'tooLong' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it.each([[413, 'tooLong'], [429, 'rateLimited'], [500, 'failed'], [422, 'failed']])('maps HTTP %i to %s', async (status, code) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(status, {})))
    const m = await load()
    await expect(m.translateText('Hello', 'en', 'hi')).rejects.toMatchObject({ code })
  })

  it('wakes a sleeping server: reports "waking" once, waits for /health, then retries', async () => {
    const fetch = vi.fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch')) // the Space's wake-up page (no CORS)
      .mockRejectedValueOnce(new TypeError('Failed to fetch')) // /health: still asleep
      .mockResolvedValueOnce(json(200, { status: 'ok', models_loaded: true })) // /health: up
      .mockResolvedValueOnce(json(200, { translation: 'Hello' })) // retry
    vi.stubGlobal('fetch', fetch)
    const m = await load()
    const onWaking = vi.fn()
    const done = m.translateText('नमस्ते', 'hi', 'en', { onWaking })
    await vi.advanceTimersByTimeAsync(10_000)
    await expect(done).resolves.toBe('Hello')
    expect(onWaking).toHaveBeenCalledTimes(1)
    expect(fetch.mock.calls.map((c) => c[0])).toEqual([`${URL}/translate`, `${URL}/health`, `${URL}/health`, `${URL}/translate`])
  })

  it('reports "waking" when the first answer is slow and /health does not answer', async () => {
    let answer
    vi.stubGlobal('fetch', vi.fn((url) => url.endsWith('/health') ? Promise.reject(new TypeError('Failed to fetch')) : new Promise((r) => { answer = r })))
    const m = await load()
    const onWaking = vi.fn()
    const done = m.translateText('Hello', 'en', 'hi', { onWaking })
    await vi.advanceTimersByTimeAsync(2900)
    expect(onWaking).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(200)
    expect(onWaking).toHaveBeenCalledTimes(1)
    answer(json(200, { translation: 'नमस्ते' }))
    await expect(done).resolves.toBe('नमस्ते')
  })

  it('does not say "waking" when the server is up but busy with a long text', async () => {
    let answer
    vi.stubGlobal('fetch', vi.fn((url) => url.endsWith('/health') ? Promise.resolve(json(200, { status: 'ok', models_loaded: true })) : new Promise((r) => { answer = r })))
    const m = await load()
    const onWaking = vi.fn()
    const done = m.translateText('long text', 'en', 'hi', { onWaking })
    await vi.advanceTimersByTimeAsync(8000)
    answer(json(200, { translation: 'लंबा' }))
    await expect(done).resolves.toBe('लंबा')
    expect(onWaking).not.toHaveBeenCalled()
  })

  it('gives up after about 90 seconds if the server never wakes', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const m = await load()
    const done = m.translateText('Hello', 'en', 'hi')
    const check = expect(done).rejects.toMatchObject({ code: 'unavailable' })
    await vi.advanceTimersByTimeAsync(95_000)
    await check
  })
})

describe('translate (quick phrases first)', () => {
  it('uses the human translation of a quick phrase without calling the server, even offline', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('navigator', { onLine: false })
    const m = await load()
    await expect(m.translate('मुझे पानी चाहिए', 'hi', 'en')).resolves.toEqual({ text: 'I need water', say: 'I need water', from: 'phrase' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('works for quick phrases even with no server configured', async () => {
    const m = await load('')
    expect(m.canTranslate('Thank you', 'en', 'hi')).toBe(true)
    expect(m.canTranslate('Thank you very much', 'en', 'hi')).toBe(false)
    await expect(m.translate('Thank you', 'en', 'hi')).resolves.toMatchObject({ text: 'धन्यवाद', from: 'phrase' })
  })

  it('sends anything else to the server', async () => {
    const fetch = vi.fn().mockResolvedValue(json(200, { translation: 'मुझे बहुत प्यास लगी है' }))
    vi.stubGlobal('fetch', fetch)
    const m = await load()
    await expect(m.translate('I am very thirsty', 'en', 'hi')).resolves.toEqual({ text: 'मुझे बहुत प्यास लगी है', say: 'मुझे बहुत प्यास लगी है', from: 'server' })
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})

describe('translateLines (subtitles)', () => {
  it('translates quick-phrase lines locally and batches the rest into one request', async () => {
    const fetch = vi.fn().mockResolvedValue(json(200, { translation: 'मैं घर जा रहा हूँ।\nकल मिलते हैं।' }))
    vi.stubGlobal('fetch', fetch)
    const m = await load()
    const out = await m.translateLines(['I am going home.', 'Thank you', '  ', 'See you  tomorrow.'], 'en', 'hi')
    expect(out).toEqual([
      { text: 'मैं घर जा रहा हूँ।', from: 'server' },
      { text: 'धन्यवाद', from: 'phrase' },
      { text: '', from: 'empty' },
      { text: 'कल मिलते हैं।', from: 'server' },
    ])
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(JSON.parse(fetch.mock.calls[0][1].body).text).toBe('I am going home.\nSee you tomorrow.')
  })

  it('splits into several requests when the lines are longer than the limit', async () => {
    const fetch = vi.fn(async (_url, init) => json(200, { translation: JSON.parse(init.body).text.toUpperCase() }))
    vi.stubGlobal('fetch', fetch)
    const m = await load()
    const line = 'a'.repeat(700)
    const progress = vi.fn()
    const out = await m.translateLines([line, line, line, line], 'en', 'hi', { onProgress: progress })
    expect(fetch).toHaveBeenCalledTimes(2) // 2 lines (1401 chars) fit in 2000, a third would not
    for (const call of fetch.mock.calls) expect(JSON.parse(call[1].body).text.length).toBeLessThanOrEqual(2000)
    expect(out.map((o) => o.text)).toEqual(Array(4).fill('A'.repeat(700)))
    expect(progress).toHaveBeenLastCalledWith(2, 2)
  })

  it('fails rather than mixing up lines if the answer has a different number of lines', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(200, { translation: 'one line only' })))
    const m = await load()
    await expect(m.translateLines(['first line', 'second line'], 'en', 'hi')).rejects.toMatchObject({ code: 'failed' })
  })

  it('works offline with no server when every line is a quick phrase', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('navigator', { onLine: false })
    const m = await load('')
    expect(m.canTranslateLines(['नमस्ते', 'धन्यवाद'], 'hi', 'en')).toBe(true)
    expect(m.canTranslateLines(['नमस्ते', 'आज मौसम अच्छा है'], 'hi', 'en')).toBe(false)
    await expect(m.translateLines(['नमस्ते', 'धन्यवाद'], 'hi', 'en')).resolves.toEqual([
      { text: 'Hello', from: 'phrase' },
      { text: 'Thank you', from: 'phrase' },
    ])
    expect(fetch).not.toHaveBeenCalled()
  })
})
