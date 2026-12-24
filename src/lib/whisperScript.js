// Whisper often writes spoken Hindi in Urdu (Arabic) script: the two sound almost the same. When the
// language is Hindi, Saathi stops Whisper from choosing any token that starts an Arabic-script letter,
// so it has to write Devanagari instead.
//
// Whisper's vocabulary is byte-level BPE: each UTF-8 byte is shown as one character. Arabic-script
// letters (U+0600–U+077F) all start with the bytes 0xD8–0xDD, which no other script uses as a first
// byte, and those bytes are shown as the characters Ø Ù Ú Û Ü Ý. Devanagari (0xE0 …) and Latin
// letters are never affected.
const ARABIC_LEAD_BYTES = /[\u00D8-\u00DD]/

/** vocab: Map or object of token string → id. Returns the ids to suppress for Hindi. */
export function arabicScriptTokenIds(vocab) {
  const entries = vocab instanceof Map ? vocab.entries() : Object.entries(vocab ?? {})
  const ids = []
  for (const [token, id] of entries) if (ARABIC_LEAD_BYTES.test(token)) ids.push(id)
  return ids.sort((a, b) => a - b)
}
