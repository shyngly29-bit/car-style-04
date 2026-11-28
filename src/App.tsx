import { Suspense, useCallback, useEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Overlay, { Loader } from './ui/Overlay'
import { ui, useUI } from './store'
import { buildTimeline, initScroll, playIntro, END } from './timeline'
import { anchorsRef } from './scene/Experience'
import { CONTACT, UI, waLink } from './content'

import Experience from './scene/Experience'

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/* Fallback для устройств без WebGL */
function Fallback() {
  return (
    <main className="fallback">
      <img src={`${import.meta.env.BASE_URL}gallery/work-1.jpg`} alt="Работа CAR STYLE 04 — поликы Hyundai Solaris" />
      <div>
        <h1>CAR STYLE <span>04</span></h1>
        <p>{UI.slogan.kk} / {UI.slogan.ru}</p>
        <p>360° поликтер · Поликы 360 · {CONTACT.city.ru}</p>
        <a className="btn-red" href={waLink(UI.waHello.ru)}>WhatsApp {CONTACT.phone}</a>
      </div>
    </main>
  )
}

export default function App() {
  const [gl] = useState(hasWebGL)
  const mode = useUI((s) => s.mode)
  const onReady = useCallback(() => {
    if (ui.get().loaded) return
    ui.set({ loaded: true })
  }, [])

  useEffect(() => {
    const unsub = ui.sub(() => {
      const s = ui.get()
      if (s.loaded && s.entered && anchorsRef.current && !(window as any).__tl) {
        const tl = buildTimeline(anchorsRef.current)
        ;(window as any).__tl = tl
        ;(window as any).__anchors = anchorsRef.current
        window.scrollTo(0, 0)
        document.documentElement.classList.add('locked')
        playIntro(() => {
          ui.set({ introDone: true })
          document.documentElement.classList.remove('locked')
          initScroll(tl)
          ScrollTrigger.refresh()
        })
      }
    })
    return () => { unsub() }
  }, [])

  if (!gl) return <Fallback />
  return (
    <>
      <div className={`stage ${mode !== 'tour' ? 'interactive' : ''}`}>
        <Suspense fallback={null}>
          <Experience onReady={onReady} />
        </Suspense>
      </div>
      <div id="track" style={{ height: `${END * 70 + 100}vh` }} aria-hidden />
      <Overlay />
      <Loader />
    </>
  )
}
