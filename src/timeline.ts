import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { S, ui, device } from './store'
import { SCENES } from './content'
import type { CarAnchors } from './scene/Car'

gsap.registerPlugin(ScrollTrigger)

/* Временные метки сцен (условные единицы шкалы) */
export const AT: Record<string, number> = {
  home: 0, film: 2.0, studio: 3.4, tint: 4.8, color: 6.2, interior: 7.8, config: 10.8, works: 12.2, final: 13.8,
}
export const END = 15.4

export let lenis: Lenis | null = null
let st: ScrollTrigger | null = null

/* Интро «Пробуждение» — не зависит от скролла */
export function playIntro(onDone: () => void) {
  const d = device.reduced ? 0.01 : 1
  const tl = gsap.timeline({ onComplete: onDone })
  tl.to(S, { drl: 1, duration: 0.5 * d, ease: 'power2.out' }, 0.5 * d)
    .to(S, { drl: 0.6, duration: 0.15 * d, yoyo: true, repeat: 1 }, 1.05 * d)
    .to(S, { head: 1, duration: 0.9 * d, ease: 'expo.out' }, 1.7 * d)
    .to(S, { reveal: 1, duration: 2.4 * d, ease: 'power2.inOut' }, 1.9 * d)
    .fromTo('.intro-logo', { autoAlpha: 0, y: 24, letterSpacing: '0.5em' }, { autoAlpha: 1, y: 0, letterSpacing: '0.18em', duration: 1.4 * d, ease: 'power3.out' }, 2.6 * d)
    .fromTo('.intro-slogan', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1 * d }, 3.3 * d)
    .fromTo('.chrome', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 * d }, 3.4 * d)
  return tl
}

export function buildTimeline(a: CarAnchors) {
  const s = a.steering
  const E = 'power2.inOut'
  const tl = gsap.timeline({ paused: true, defaults: { ease: E } })
  const cam = (at: number, dur: number, p: number[], t: number[], extra: gsap.TweenVars = {}) =>
    tl.to(S, { px: p[0], py: p[1], pz: p[2], tx: t[0], ty: t[1], tz: t[2], duration: dur, ...extra }, at)

  // 01 → 02 Въезд в студию
  tl.to('.intro', { autoAlpha: 0, y: -40, duration: 0.4 }, 0.05)
  tl.to(S, { carZ: 0, duration: 1.4, ease: 'power1.inOut' }, 0.2)
  tl.to(S, { leds: 1, env: 1, duration: 1.2, ease: 'none' }, 0.3)
  cam(0.2, 1.6, [4.7, 1.35, 5.6], [0, 0.6, 0], { fov: 34 })

  // 02 Поликы 360 — главный продукт: дверь открывается, свет на пол салона
  const side = Math.sign(a.doorL.x) || 1
  cam(AT.film - 0.2, 0.9, [s.x + side * 2.9, 1.75, s.z - 2.3], [s.x + side * 0.2, 0.28, s.z - 0.35], { fov: 40 })
  tl.to(S, { door: 1, cabin: 0.9, mats: 1, duration: 0.6 }, AT.film + 0.15)
  tl.to(S, { door: 0, cabin: 0, mats: 0, duration: 0.45 }, AT.studio - 0.5)

  // 03 Студия — собственное производство, три четверти спереди
  cam(AT.studio - 0.2, 0.9, [4.7, 1.35, 5.6], [0, 0.6, 0], { fov: 34 })

  // 04 Тонировка — борт
  cam(AT.tint - 0.3, 1.0, [5.4, 1.15, 0.3], [0, 0.95, -0.1], { fov: 30 })
  tl.to(S, { tintP: 1, duration: 0.9, ease: 'none' }, AT.tint + 0.4)

  // 05 Преображение — облёт + волна цвета
  const R = 6.2
  const orbit = [0.5, -0.4, -1.4, -2.4, -3.2]
  orbit.forEach((ang, i) =>
    cam(AT.color - 0.2 + i * 0.34, 0.34, [R * Math.sin(Math.PI / 2 + ang * 0.45 + 0.6), 1.5 + (i % 2) * 0.35, R * Math.cos(Math.PI / 2 + ang * 0.45 + 0.6)], [0, 0.6, 0], { ease: i === 0 ? 'power2.in' : i === orbit.length - 1 ? 'power2.out' : 'none' }),
  )
  tl.to(S, { wave: 1, duration: 1.2, ease: 'none' }, AT.color + 0.2)

  // 06 Салон — к двери водителя, дверь открывается, камера внутрь
  cam(AT.interior - 0.1, 0.5, [s.x + side * 4.2, s.y + 0.75, s.z - 1.6], [s.x + side * 0.6, s.y, s.z - 0.6], { fov: 36 })
  tl.to(S, { door: 1, duration: 0.5 }, AT.interior + 0.3)
  tl.to(S, { cabin: 1, duration: 0.6 }, AT.interior + 0.5)
  // бронеплёнка салона — проходит по панели, пока камера внутри
  tl.to(S, { ifilm: 1, duration: 0.75, ease: 'none' }, AT.interior + 1.2)
  cam(AT.interior + 0.7, 0.4, [s.x + side * 1.35, s.y + 0.3, s.z - 0.75], [s.x, s.y + 0.05, s.z + 0.4], { fov: 48, ease: 'power1.in' })
  cam(AT.interior + 1.1, 0.45, [s.x, s.y + 0.26, s.z - 0.62], [s.x * 0.4, s.y - 0.02, s.z + 1.3], { fov: 58, ease: 'power2.out' })
  // выход из салона тем же путём
  cam(AT.config - 0.9, 0.3, [s.x + side * 1.35, s.y + 0.3, s.z - 0.75], [s.x, s.y + 0.05, s.z + 0.4], { fov: 44, ease: 'power1.in' })
  cam(AT.config - 0.6, 0.4, [5.6, 2.1, 5.9], [0, 0.6, 0], { fov: 34, ease: 'power2.out' })
  tl.to(S, { door: 0, cabin: 0.35, duration: 0.4 }, AT.config - 0.6)

  // 07 Конфигуратор — пауза, управление у пользователя (OrbitControls)

  // 08 Портфолио — выставочная зона
  cam(AT.works - 0.2, 0.7, [3.4, 1.65, 0.1], [-6, 1.85, 0], { fov: 40 })
  tl.to(S, { gallery: 1, duration: 0.5 }, AT.works)
  tl.to(S, { gallery: 0.15, duration: 0.4 }, AT.final - 0.2)

  // 09 Финал — выезд, задние фонари
  cam(AT.final - 0.2, 0.8, [0.6, 1.25, -6.8], [0, 0.8, 1.5], { fov: 34 })
  tl.to(S, { tail: 1, duration: 0.4 }, AT.final + 0.3)
  tl.to(S, { carZ: 6.5, exit: 1, duration: 1.1, ease: 'power2.in' }, AT.final + 0.45)
  cam(AT.final + 0.6, 0.9, [0, 1.6, -4.5], [0, 0.9, 6], { fov: 30 })

  // Тексты сцен
  const ranges: [string, number, number][] = [
    ['studio', AT.studio, AT.tint - 0.3],
    ['film', AT.film, AT.studio - 0.3],
    ['tint', AT.tint, AT.color - 0.3],
    ['color', AT.color, AT.interior - 0.3],
    ['interior', AT.interior + 1.2, AT.config - 0.85],
    ['works', AT.works + 0.3, AT.final - 0.3],
  ]
  for (const [k, a0, a1] of ranges) {
    tl.fromTo(`[data-copy="${k}"]`, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' }, a0 + 0.2)
    tl.to(`[data-copy="${k}"]`, { autoAlpha: 0, y: -40, duration: 0.25, ease: 'power2.in' }, a1 - 0.25)
  }
  tl.fromTo('[data-copy="final"]', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.4 }, AT.final + 1.1)
  tl.set({}, {}, END)
  return tl
}

export function initScroll(tl: gsap.core.Timeline) {
  window.scrollTo(0, 0)
  lenis = new Lenis({ lerp: device.reduced ? 1 : 0.085, smoothWheel: !device.reduced, wheelMultiplier: 0.9 })
  lenis.on('scroll', ScrollTrigger.update)
  ;(window as any).__lenis = lenis
  gsap.ticker.add((t) => lenis?.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)

  const order = SCENES.map((s) => AT[s.id])
  st = ScrollTrigger.create({
    trigger: '#track',
    start: 'top top',
    end: 'bottom bottom',
    scrub: device.reduced ? true : 0.8,
    animation: tl,
    onUpdate: (self) => {
      const t = self.progress * END
      let idx = 0
      order.forEach((v, i) => { if (t >= v - 0.25) idx = i })
      const mode = idx === 6 && t < AT.works - 0.35 ? 'config' : idx === 7 && t < AT.final - 0.3 ? 'gallery' : 'tour'
      const cur = ui.get()
      if (cur.scene !== idx || cur.mode !== mode || Math.abs(cur.progress - self.progress) > 0.002)
        ui.set({ scene: idx, mode, progress: self.progress, focus: mode === 'gallery' ? cur.focus : -1 })
    },
  })
}

export function goTo(id: string) {
  if (!st || !lenis) return
  const t = AT[id] + (id === 'home' ? 0 : id === 'config' ? 0.6 : id === 'works' ? 0.7 : id === 'final' ? 1.4 : 0.8)
  const y = st.start + (st.end - st.start) * (t / END)
  ui.set({ menuOpen: false, focus: -1 })
  lenis.scrollTo(y, { duration: device.reduced ? 0 : 2.2, easing: (x: number) => 1 - Math.pow(1 - x, 3) })
}

export function setScrollLocked(locked: boolean) {
  if (!lenis) return
  locked ? lenis.stop() : lenis.start()
}
