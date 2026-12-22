// Copies the Tesseract.js worker and LSTM cores from node_modules into public/tesseract/,
// so Read mode loads them from our own site (never a CDN) and they always match the installed version.
// Runs before `dev` and `build`. The copied files are git-ignored; the language models in public/tesseract/lang/ are committed.
import { copyFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const tessDist = join(dirname(require.resolve('tesseract.js/package.json')), 'dist')
const coreDir = dirname(require.resolve('tesseract.js-core/package.json'))

mkdirSync('public/tesseract/core', { recursive: true })
copyFileSync(join(tessDist, 'worker.min.js'), 'public/tesseract/worker.min.js')
// The worker picks one of these by CPU features when using the LSTM engine (OEM 1)
for (const f of ['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'])
  copyFileSync(join(coreDir, f), join('public/tesseract/core', f))
console.log('copied Tesseract worker and cores to public/tesseract/')
