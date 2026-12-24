// Web Worker: speech → timed subtitles with Whisper (Transformers.js), so the page stays responsive.
// Uses WebGPU when the device has it, else WebAssembly. Nothing here sends audio anywhere: the
// only network requests are the one-time model download from Hugging Face and the ONNX runtime
// from Saathi's own site (bundled by Vite, never a CDN), both cached by Transformers.js for offline use.
//
// In:  { type: 'run', audio: Float32Array (16 kHz mono), model: 'fast' | 'accurate', language: 'en' | 'hi' }
// Out: { type: 'download', loaded, total }   model download progress (bytes; only the first time)
//      { type: 'ready', device, total }      model running on 'webgpu' | 'wasm'; audio cut into `total` chunks
//      { type: 'progress', done, total, cues } chunk `done` of `total` finished, with its new cues
//      { type: 'done' } | { type: 'error', message }
import { env, pipeline } from '@huggingface/transformers'
// The "asyncify" build is the one Transformers.js uses for both WebGPU and WebAssembly.
import ortMjs from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url'
import ortWasm from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url'
import { CACHE_NAME, WHISPER_MODELS, modelIsCached } from './whisperModels.js'
import { arabicScriptTokenIds } from './whisperScript.js'
import { SAMPLE_RATE, chunkToCues, planChunks } from './subtitles.js'

env.allowLocalModels = false // never look for models on Saathi's own site
// Load the ONNX runtime from Saathi's own site instead of the default jsDelivr CDN
env.backends.onnx.wasm.wasmPaths = {
  mjs: new URL(ortMjs, self.location.href).href,
  wasm: new URL(ortWasm, self.location.href).href,
}

let current = null // { model, device, asr }

async function hasWebGPU() {
  try {
    return Boolean(await navigator.gpu?.requestAdapter())
  } catch {
    return false
  }
}

async function isCached(model) {
  try {
    const keys = await (await caches.open(CACHE_NAME)).keys()
    return modelIsCached(model, keys.map((r) => r.url))
  } catch {
    return false
  }
}

async function load(model) {
  if (current?.model === model) return current
  if (current) await current.asr.dispose().catch(() => {})
  current = null

  const { id, revision, dtype, mb } = WHISPER_MODELS[model]
  const expected = mb * 1e6
  const progress_callback = (p) => {
    if (p.status === 'progress_total') {
      postMessage({ type: 'download', loaded: p.loaded, total: Math.max(p.total, expected) })
    }
  }
  // Only ask for progress when downloading: with a progress callback, Transformers.js 4 also asks
  // Hugging Face for file sizes (from `main`, not the pinned revision) on every load, even offline.
  const cached = await isCached(model)
  // Pin the revision in the URL template rather than with `revision`: Transformers.js 4.3 checks some
  // files (tokenizer_config.json, preprocessor_config.json) at `main` whatever revision is given,
  // which misses the cache and fails offline. With the commit in the template, every file (and its
  // cache key) uses the pinned URL. One model loads at a time, so a global setting is safe here.
  env.remotePathTemplate = `{model}/resolve/${revision}/`
  const make = (device) =>
    pipeline('automatic-speech-recognition', id, {
      dtype,
      device,
      ...(cached ? {} : { progress_callback }),
    })

  let device = (await hasWebGPU()) ? 'webgpu' : 'wasm'
  let asr
  try {
    asr = await make(device)
  } catch (err) {
    if (device !== 'webgpu') throw err
    device = 'wasm' // WebGPU is there but can't run this model: fall back (the files are cached by now)
    asr = await make(device)
  }
  // For Hindi: no Arabic-script tokens (see whisperScript.js), on top of Whisper's own suppressed tokens
  const hindiSuppress = [...(asr.model.generation_config?.suppress_tokens ?? []), ...arabicScriptTokenIds(asr.tokenizer.get_vocab())]
  current = { model, device, asr, hindiSuppress }
  return current
}

self.onmessage = async ({ data }) => {
  if (data.type !== 'run') return
  try {
    const { asr, device, hindiSuppress } = await load(data.model)
    const audio = data.audio
    const chunks = planChunks(audio, SAMPLE_RATE)
    postMessage({ type: 'ready', device, total: chunks.length })
    for (const [i, chunk] of chunks.entries()) {
      let cues = []
      if (!chunk.silent) {
        const out = await asr(audio.subarray(chunk.startSample, chunk.endSample), {
          language: data.language,
          task: 'transcribe',
          return_timestamps: true,
          ...(data.language === 'hi' ? { suppress_tokens: hindiSuppress } : {}),
        })
        cues = chunkToCues(out.chunks, chunk.start, chunk.end)
      }
      postMessage({ type: 'progress', done: i + 1, total: chunks.length, cues })
    }
    postMessage({ type: 'done' })
  } catch (err) {
    postMessage({ type: 'error', message: String(err?.message ?? err).slice(0, 300) })
  }
}
