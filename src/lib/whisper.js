// Main-thread side of Video mode: get the sound out of a video or audio file, and run Whisper in a
// Web Worker. Everything happens on the device; the file is never uploaded.
import { SAMPLE_RATE } from './subtitles.js'
import { CACHE_NAME, modelIsCached } from './whisperModels.js'

export class DecodeError extends Error {}

/** File → 16 kHz mono Float32Array (what Whisper expects), plus its duration in seconds. */
export async function decodeAudio(file) {
  const Ctx = window.AudioContext || window.webkitAudioContext
  const ctx = new Ctx()
  let decoded
  try {
    decoded = await ctx.decodeAudioData(await file.arrayBuffer())
  } catch {
    throw new DecodeError('decode')
  } finally {
    ctx.close?.()
  }
  // Resample and mix down to mono in one step.
  const length = Math.max(1, Math.ceil(decoded.duration * SAMPLE_RATE))
  const offline = new OfflineAudioContext(1, length, SAMPLE_RATE)
  const source = offline.createBufferSource()
  source.buffer = decoded
  source.connect(offline.destination)
  source.start()
  const rendered = await offline.startRendering()
  return { audio: rendered.getChannelData(0), duration: decoded.duration }
}

/** Is this model already in the browser's cache (so Video works offline)? */
export async function isModelCached(model) {
  try {
    if (!('caches' in window)) return false
    const keys = await (await caches.open(CACHE_NAME)).keys()
    return modelIsCached(model, keys.map((r) => r.url))
  } catch {
    return false
  }
}

/** Phones are much slower at this, so Video mode warns about long files there. */
export function isPhone() {
  if (navigator.userAgentData) return navigator.userAgentData.mobile
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
}

/**
 * Runs Whisper in a worker. The worker (and the model in it) is kept between runs; cancel()
 * terminates it, and the next run starts a new one (the model then loads from the cache).
 */
export class Transcriber {
  worker = null

  run({ audio, model, language }, onMessage) {
    this.worker ??= new Worker(new URL('./whisper.worker.js', import.meta.url), { type: 'module' })
    return new Promise((resolve, reject) => {
      this.reject = reject
      this.worker.onmessage = ({ data }) => {
        if (data.type === 'done') resolve()
        else if (data.type === 'error') reject(new Error(data.message))
        else onMessage(data)
      }
      this.worker.onerror = (e) => reject(new Error(e.message || 'worker error'))
      // A copy is sent (not transferred), so the caller keeps its audio for another run.
      this.worker.postMessage({ type: 'run', audio, model, language })
    })
  }

  cancel() {
    this.worker?.terminate()
    this.worker = null
    this.reject?.(Object.assign(new Error('cancelled'), { cancelled: true }))
  }
}
