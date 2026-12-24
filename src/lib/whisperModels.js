// The two speech-recognition models Video mode offers. Both are OpenAI Whisper (multilingual),
// converted to ONNX by the onnx-community on Hugging Face and quantized. They download once from
// Hugging Face's public CDN (no token) and are kept in the browser's cache by Transformers.js, so
// Video works offline afterwards. Revisions are pinned.
//
// Tested on English and Hindi clips (see the README):
// - base cannot write Hindi in Devanagari at any precision (it writes Urdu script, or English when
//   Urdu is blocked), so Fast is English only and Hindi always uses Accurate.
// - small with an 8-bit encoder dropped half of a Hindi clip; 4-bit got every sentence, and 4-bit
//   is also what WebGPU runs best.
export const WHISPER_MODELS = {
  fast: {
    id: 'onnx-community/whisper-base',
    revision: '27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c',
    dtype: 'q8',
    files: ['onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx'],
    mb: 77,
    languages: ['en'],
  },
  accurate: {
    id: 'onnx-community/whisper-small',
    revision: '36050c46d777d46dc4b5f43f6d90574fc38f8732',
    dtype: 'q4',
    files: ['onnx/encoder_model_q4.onnx', 'onnx/decoder_model_merged_q4.onnx'],
    mb: 299,
    languages: ['en', 'hi'],
  },
}

/** The model to use: the chosen one if it supports the language, else Accurate. */
export const modelFor = (chosen, language) =>
  WHISPER_MODELS[chosen]?.languages.includes(language) ? chosen : 'accurate'

/** Given the URLs in Transformers.js's cache, is this model fully downloaded? */
export function modelIsCached(model, cachedUrls) {
  const { id, revision, files } = WHISPER_MODELS[model]
  return files.every((f) => cachedUrls.some((url) => url.includes(`${id}/resolve/${revision}/${f}`)))
}

export const CACHE_NAME = 'transformers-cache' // Transformers.js's own cache
