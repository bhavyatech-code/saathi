// Checks the CLAUDE.md language rules. Runs before every build (npm run build); fails the build on any problem.
//  1. en.js and hi.js have exactly the same keys
//  2. {placeholders} match between the two languages
//  3. Hindi strings contain no Latin letters (TalkBack's Hindi voice misreads them)
//  4. Components contain no hard-coded UI text
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import en from '../src/i18n/en.js'
import hi from '../src/i18n/hi.js'

const isLeaf = (v) => typeof v === 'string' || (v && typeof v === 'object' && 'say' in v)
const flat = (o, p = '') =>
  Object.entries(o).flatMap(([k, v]) => (isLeaf(v) ? [[p + k, v]] : flat(v, `${p}${k}.`)))
const strings = (v) => (typeof v === 'string' ? [v] : [v.text, v.say])
const placeholders = (v) => strings(v).flatMap((s) => s.match(/\{\w+\}/g) ?? []).sort().join(',')

const E = new Map(flat(en))
const H = new Map(flat(hi))
const problems = []

for (const k of E.keys()) if (!H.has(k)) problems.push(`missing in hi.js: ${k}`)
for (const k of H.keys()) if (!E.has(k)) problems.push(`missing in en.js: ${k}`)
for (const [k, v] of E) if (H.has(k) && placeholders(v) !== placeholders(H.get(k)))
  problems.push(`placeholders differ: ${k} (en: ${placeholders(v) || 'none'}, hi: ${placeholders(H.get(k)) || 'none'})`)
for (const [k, v] of H) {
  const latin = strings(v).join(' ').replace(/\{\w+\}/g, '').match(/[A-Za-z]+/g)
  if (latin) problems.push(`Latin letters in hi.js ${k}: ${latin.join(' ')}`)
}

// Text between JSX tags, or in label-like attributes, written directly in a component.
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]))
for (const file of walk('src').filter((f) => f.endsWith('.jsx'))) {
  readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    // A tag's closing '>' directly follows a name, quote, } or / (a comparison like "a > b" has a space before it).
    if (/(?<=[\w"'}/])>\s*[A-Za-z\u0900-\u097F][^<>{}]*</.test(line) || /(aria-label|placeholder|title|alt)="[^"]*[A-Za-z\u0900-\u097F]/.test(line))
      problems.push(`hard-coded text? ${file}:${i + 1}: ${line.trim()}`)
  })
}

if (problems.length) {
  console.error(`i18n check failed:\n  ${problems.join('\n  ')}`)
  process.exit(1)
}
console.log(`i18n check passed: ${E.size} keys in both languages, no Latin in Hindi, no hard-coded text.`)
