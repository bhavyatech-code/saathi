import { useEffect, useRef } from 'react'
import { textLang, useI18n } from '../i18n'

// Full-screen, maximum-size text so a deaf/hearing person can read it across a counter.
export default function BigView({ text, onClose }) {
  const { lang, t } = useI18n()
  const closeRef = useRef(null)

  useEffect(() => {
    const prevFocus = document.activeElement
    closeRef.current?.focus()
    document.documentElement.requestFullscreen?.().catch(() => {})
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
      prevFocus?.focus?.()
    }
  }, [onClose])

  const len = text.length
  const size = len < 20 ? 'text-[18vw]' : len < 60 ? 'text-[10vw]' : len < 150 ? 'text-[7vw]' : 'text-[5vw]'

  return (
    <div role="dialog" aria-modal="true" aria-label={t.bigView.label} className="fixed inset-0 z-50 flex flex-col bg-black">
      <button
        ref={closeRef}
        onClick={onClose}
        className="m-4 self-end min-h-16 min-w-16 rounded-2xl border-4 border-white bg-black px-6 text-2xl font-bold text-white"
      >
        {t.bigView.close}
      </button>
      <p
        lang={textLang(text, lang)}
        className={`flex flex-1 items-center justify-center overflow-auto p-6 text-center font-bold leading-tight break-words text-yellow-300 ${size}`}
      >
        {text}
      </p>
    </div>
  )
}
