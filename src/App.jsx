import { Suspense, lazy, useEffect, useState } from 'react'
import { useI18n } from './i18n'
import LanguageSwitch from './components/LanguageSwitch'
import ModeTabs, { MODES } from './components/ModeTabs'
import TalkMode from './modes/TalkMode'
import ListenMode from './modes/ListenMode'
import ReadMode from './modes/ReadMode'
import ConversationMode from './modes/ConversationMode'
import SignMode from './modes/SignMode'

// Video mode (and Whisper with it) is only loaded the first time its tab opens.
const VideoMode = lazy(() => import('./modes/VideoMode'))

const MODE_KEY = 'saathi.mode'

function savedMode() {
  try {
    const m = localStorage.getItem(MODE_KEY)
    if (MODES.includes(m)) return m
  } catch { /* ignore */ }
  return 'talk'
}

export default function App() {
  const { t } = useI18n()
  const [mode, setMode] = useState(savedMode)
  const [videoOpened, setVideoOpened] = useState(false)
  useEffect(() => { if (mode === 'video') setVideoOpened(true) }, [mode])

  const changeMode = (m) => {
    setMode(m)
    try { localStorage.setItem(MODE_KEY, m) } catch { /* ignore */ }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold text-yellow-300">{t.appName}</h1>
            <p className="text-xl">{t.tagline}</p>
          </div>
          <LanguageSwitch />
        </div>
        <ModeTabs mode={mode} onChange={changeMode} />
      </header>
      {/* Modes stay mounted, so Talk's text, Listen's captions and Video's subtitles survive switching tabs */}
      <main>
        <div role="tabpanel" id="panel-talk" aria-labelledby="tab-talk" hidden={mode !== 'talk'}>
          <TalkMode />
        </div>
        <div role="tabpanel" id="panel-listen" aria-labelledby="tab-listen" hidden={mode !== 'listen'}>
          <ListenMode active={mode === 'listen'} />
        </div>
        <div role="tabpanel" id="panel-read" aria-labelledby="tab-read" hidden={mode !== 'read'}>
          <ReadMode active={mode === 'read'} />
        </div>
        <div role="tabpanel" id="panel-video" aria-labelledby="tab-video" hidden={mode !== 'video'}>
          {videoOpened && (
            <Suspense fallback={null}>
              <VideoMode active={mode === 'video'} />
            </Suspense>
          )}
        </div>
        <div role="tabpanel" id="panel-conversation" aria-labelledby="tab-conversation" hidden={mode !== 'conversation'}>
          <ConversationMode active={mode === 'conversation'} />
        </div>
        <div role="tabpanel" id="panel-sign" aria-labelledby="tab-sign" hidden={mode !== 'sign'}>
          <SignMode active={mode === 'sign'} />
        </div>
      </main>
    </div>
  )
}
