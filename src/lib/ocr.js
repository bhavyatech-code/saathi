// On-device OCR with Tesseract.js. Photos never leave the phone.
// Tesseract (and its ~7 MB of engine + language files) is loaded only when Read mode first opens.
// All files come from our own site (public/tesseract/); the service worker caches them at runtime.
const base = () => new URL(`${import.meta.env.BASE_URL}tesseract/`, location.href).href

let workerPromise = null
let onLog = () => {}

// Receives Tesseract's log messages: { status, progress } with progress from 0 to 1.
export const setOcrLogger = (fn) => { onLog = fn }

export function getOcrWorker() {
  if (!workerPromise) {
    workerPromise = import('tesseract.js').then(({ createWorker, OEM }) =>
      createWorker(['eng', 'hin'], OEM.LSTM_ONLY, {
        workerPath: `${base()}worker.min.js`,
        corePath: `${base()}core`,
        langPath: `${base()}lang`, // fast models from tessdata_fast, gzipped
        gzip: true,
        workerBlobURL: false, // load the worker from its own URL so the service worker can cache it for offline use
        logger: (m) => onLog(m),
      }),
    )
    workerPromise.catch(() => { workerPromise = null }) // allow a retry, e.g. once back online
  }
  return workerPromise
}

export async function terminateOcrWorker() {
  if (!workerPromise) return
  const w = await workerPromise.catch(() => null)
  workerPromise = null
  await w?.terminate()
}

// Prepare a photo for OCR: scale down to at most maxWidth, grayscale, and stretch the contrast
// so the darkest 1% becomes black and the lightest 1% white. Returns a canvas.
export async function preprocessPhoto(file, maxWidth = 1600) {
  const bmp = await createImageBitmap(file) // browsers apply the photo's EXIF rotation here
  const scale = Math.min(1, maxWidth / bmp.width)
  const w = Math.round(bmp.width * scale)
  const h = Math.round(bmp.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(bmp, 0, 0, w, h)
  bmp.close?.()

  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  const n = w * h
  const gray = new Uint8ClampedArray(n)
  const hist = new Uint32Array(256)
  for (let i = 0, j = 0; j < n; i += 4, j++) {
    gray[j] = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000
    hist[gray[j]]++
  }
  let lo = 0, hi = 255, acc = 0
  while (lo < 255 && (acc += hist[lo]) < n * 0.01) lo++
  acc = 0
  while (hi > 0 && (acc += hist[hi]) < n * 0.01) hi--
  const range = Math.max(1, hi - lo)
  for (let i = 0, j = 0; j < n; i += 4, j++) {
    d[i] = d[i + 1] = d[i + 2] = ((gray[j] - lo) * 255) / range // Uint8ClampedArray clamps to 0–255
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}

// Tidy OCR output: drop trailing spaces and runs of blank lines.
export const cleanOcrText = (s) => s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
