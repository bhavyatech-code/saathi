import { DICTS, LANG_KEYS, useI18n } from '../i18n'

// "English | हिन्दी". Each button carries its own lang so TalkBack reads its name in that language.
export default function LanguageSwitch() {
  const { lang, setLang, t } = useI18n()
  return (
    <div role="group" aria-label={t.languageSwitchLabel} className="flex items-center gap-2">
      {LANG_KEYS.map((key, i) => (
        <span key={key} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden="true" className="text-2xl text-gray-400">|</span>}
          <button
            lang={key}
            aria-pressed={lang === key}
            onClick={() => lang !== key && setLang(key)}
            className={`min-h-12 min-w-12 rounded-xl border-4 px-4 text-xl font-bold ${
              lang === key ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-white bg-black text-white'
            }`}
          >
            {DICTS[key].languageName}
          </button>
        </span>
      ))}
    </div>
  )
}
