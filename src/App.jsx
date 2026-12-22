import { useI18n } from './i18n'
import LanguageSwitch from './components/LanguageSwitch'
import TalkMode from './modes/TalkMode'

export default function App() {
  const { t } = useI18n()
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold text-yellow-300">{t.appName}</h1>
          <p className="text-xl">{t.tagline}</p>
        </div>
        <LanguageSwitch />
      </header>
      {/* Mode switcher goes here once Listen / Read modes exist */}
      <main>
        <TalkMode />
      </main>
    </div>
  )
}
