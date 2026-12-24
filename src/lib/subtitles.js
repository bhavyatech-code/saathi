// Subtitle timing and .srt files. Pure functions (no browser APIs), so they are unit-tested.
//
// Whisper listens to at most 30 seconds at a time. Long audio is cut into chunks of up to 30 s,
// each cut placed at the quietest moment between 20 s and 30 s, so a cut rarely splits a word.
// Silent chunks are skipped (Whisper tends to invent text like "Thank you." for silence).

export const SAMPLE_RATE = 16000
export const MAX_CHUNK_S = 30
export const MIN_CHUNK_S = 20
const FRAME_S = 0.1
export const SILENCE_RMS = 0.003 // below this a chunk is treated as silence (about -50 dBFS)
const MIN_CUE_S = 0.5

export function rms(samples, from = 0, to = samples.length) {
  let sum = 0
  for (let i = from; i < to; i++) sum += samples[i] * samples[i]
  return to > from ? Math.sqrt(sum / (to - from)) : 0
}

/**
 * Plan the chunks Whisper will transcribe.
 * Returns [{ start, end, startSample, endSample, silent }] covering the whole audio, in seconds.
 */
export function planChunks(samples, sampleRate = SAMPLE_RATE, { maxS = MAX_CHUNK_S, minS = MIN_CHUNK_S } = {}) {
  const chunks = []
  const frame = Math.max(1, Math.round(FRAME_S * sampleRate))
  const max = Math.round(maxS * sampleRate)
  const min = Math.round(minS * sampleRate)
  let start = 0
  while (start < samples.length) {
    let end = samples.length
    if (samples.length - start > max) {
      // Quietest frame whose end falls between start+min and start+max; cut in its middle.
      let best = start + max
      let bestRms = Infinity
      for (let f = start + min - frame; f + frame <= start + max; f += frame) {
        const level = rms(samples, f, f + frame)
        if (level < bestRms) {
          bestRms = level
          best = f + Math.floor(frame / 2)
        }
      }
      end = best
    }
    chunks.push({
      start: start / sampleRate,
      end: end / sampleRate,
      startSample: start,
      endSample: end,
      silent: rms(samples, start, end) < SILENCE_RMS,
    })
    start = end
  }
  return chunks
}

/**
 * Turn Whisper's output for one chunk ([{ text, timestamp: [start, end|null] }], times relative to
 * the chunk) into cues with absolute times. A missing end (Whisper stopped mid-sentence) becomes
 * the chunk's end. Empty lines are dropped.
 */
export function chunkToCues(segments, chunkStart, chunkEnd) {
  const cues = []
  for (const seg of segments ?? []) {
    const text = (seg.text ?? '').replace(/\s+/g, ' ').trim()
    if (!text) continue
    const [s, e] = seg.timestamp ?? []
    const start = Math.min(Math.max(chunkStart + (Number.isFinite(s) ? s : 0), chunkStart), chunkEnd)
    let end = Number.isFinite(e) ? chunkStart + e : chunkEnd
    end = Math.min(Math.max(end, start), chunkEnd)
    cues.push({ start: round3(start), end: round3(end), text })
  }
  return cues
}

/**
 * Make cues safe to show and export: sorted by start, no overlaps (a cue ends when the next one
 * starts), and every cue on screen for at least half a second when there is room.
 */
export function normaliseCues(cues) {
  const sorted = cues
    .filter((c) => c.text.trim())
    .map((c) => ({ ...c }))
    .sort((a, b) => a.start - b.start)
  for (let i = 0; i < sorted.length; i++) {
    const cue = sorted[i]
    const next = sorted[i + 1]
    const limit = next ? next.start : Infinity
    if (cue.end - cue.start < MIN_CUE_S) cue.end = cue.start + MIN_CUE_S
    cue.end = round3(Math.max(cue.start, Math.min(cue.end, limit)))
  }
  return sorted
}

/** Index of the cue showing at time t (seconds), or -1. Cues must be sorted and not overlap. */
export function cueAt(cues, t) {
  let lo = 0
  let hi = cues.length - 1
  let found = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (cues[mid].start <= t) {
      found = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return found >= 0 && t < cues[found].end ? found : -1
}

const pad = (n, width = 2) => String(n).padStart(width, '0')

/** 3723.5 → "01:02:03,500" (SubRip time format). */
export function formatSrtTime(seconds) {
  const ms = Math.max(0, Math.round(seconds * 1000))
  const h = Math.floor(ms / 3600000)
  const m = Math.floor(ms / 60000) % 60
  const s = Math.floor(ms / 1000) % 60
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms % 1000, 3)}`
}

/** 75 → "1:15", 3723 → "1:02:03" (for buttons and labels). */
export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor(total / 60) % 60
  const s = total % 60
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

/**
 * Cues → SubRip (.srt) text. Empty cues are skipped and the rest numbered from 1. Blank lines
 * inside a cue would end it early in .srt, so they are removed.
 */
export function toSrt(cues, field = 'text') {
  return (
    cues
      .map((c) => ({ ...c, body: (c[field] ?? '').replace(/\r/g, '').split('\n').map((l) => l.trim()).filter(Boolean).join('\n') }))
      .filter((c) => c.body)
      .map((c, i) => `${i + 1}\n${formatSrtTime(c.start)} --> ${formatSrtTime(c.end)}\n${c.body}\n`)
      .join('\n')
  )
}

/** "My clip.final.mp4", "hi" → "My clip.final.hi.srt" (players pick up the language from the name). */
export function srtFileName(fileName, lang) {
  const base = (fileName || 'subtitles').replace(/\.[^./\\]+$/, '') || 'subtitles'
  return `${base}.${lang}.srt`
}

function round3(x) {
  return Math.round(x * 1000) / 1000
}
