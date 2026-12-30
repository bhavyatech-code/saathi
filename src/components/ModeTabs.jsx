import { useRef } from 'react'
import { fmt, useI18n } from '../i18n'

export const MODES = ['talk', 'listen', 'read', 'video', 'conversation', 'sign']

// "Talk | Listen | Read | Video | Conversation | Sign" tabs (ARIA tabs pattern). TalkBack reads "Listen, tab, 2 of 6, selected";
// arrow keys, Home and End move between tabs for keyboard and switch users.
export default function ModeTabs({ mode, onChange }) {
  const { t, announce } = useI18n()
  const refs = useRef({})

  const select = (m, focus = false) => {
    if (m !== mode) {
      onChange(m)
      announce(fmt(t.modes.selected, { mode: t.modes[m] }))
    }
    if (focus) refs.current[m]?.focus()
  }

  const onKeyDown = (e) => {
    const i = MODES.indexOf(mode)
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: MODES.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    select(MODES[(next + MODES.length) % MODES.length], true)
  }

  return (
    <div role="tablist" aria-label={t.modes.label} onKeyDown={onKeyDown} className="flex flex-wrap gap-3">
      {MODES.map((m) => (
        <button
          key={m}
          ref={(el) => (refs.current[m] = el)}
          role="tab"
          id={`tab-${m}`}
          aria-controls={`panel-${m}`}
          aria-selected={mode === m}
          tabIndex={mode === m ? 0 : -1}
          onClick={() => select(m)}
          className={`min-h-14 grow basis-32 rounded-2xl border-4 px-4 text-2xl font-bold ${
            mode === m
              ? 'border-yellow-300 bg-yellow-300 text-black underline decoration-4 underline-offset-8'
              : 'border-white bg-black text-white'
          }`}
        >
          {t.modes[m]}
        </button>
      ))}
    </div>
  )
}
