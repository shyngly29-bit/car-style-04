import { Suspense, useCallback, useEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Overlay, { Loader } from './ui/Overlay'
import { ui } from './store'
import { buildTimeline, initScroll, playIntro, END } from './timeline'
import { anchorsRef } from './scene/Experience'
import { CONTACT, waLink } from './content'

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
        <p>Твой автомобиль. Твой стиль.</p>
        <p>Поликы 3D · 10D · 360, авточехлы, накидки на панель. {CONTACT.city}, доставка по Казахстану.</p>
        <a className="btn-red" href={waLink('Здравствуйте!')}>Записаться в WhatsApp</a>
      </div>
    </main>
  )
}

export default function App() {
  const [gl] = useState(hasWebGL)
  const onReady = useCallback(() => {
    if (ui.get().loaded) return
    ui.set({ loaded: true })
  }, [])

  useEffect(() => {
    const unsub = ui.sub(() => {
      const s = ui.get()
      if (s.loaded && anchorsRef.current && !(window as any).__tl) {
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
      <div className="stage">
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
