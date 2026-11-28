/* Звук двигателя: файл public/audio/engine.mp3.
   Браузеры запрещают звук без действия пользователя, поэтому он стартует
   по кнопке «Войти» на экране загрузки (или по кнопке 🔊). */
const SRC = `${import.meta.env.BASE_URL}audio/engine.mp3`
const PLAY_SEC = 12 // сколько секунд звучит до плавного затухания
const VOL = 0.85

let el: HTMLAudioElement | null = null
let raf = 0
let stopTimer = 0

function audio() {
  if (!el) {
    el = new Audio(SRC)
    el.preload = 'auto'
  }
  return el
}

export function preloadEngine() {
  audio().load()
}

function fade(to: number, ms: number, done?: () => void) {
  const a = audio()
  cancelAnimationFrame(raf)
  const from = a.volume
  const t0 = performance.now()
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / ms)
    a.volume = from + (to - from) * k
    if (k < 1) raf = requestAnimationFrame(step)
    else done?.()
  }
  raf = requestAnimationFrame(step)
}

export function engineOn(onEnd?: () => void) {
  const a = audio()
  clearTimeout(stopTimer)
  a.currentTime = 0
  a.volume = VOL
  a.play().catch(() => onEnd?.())
  stopTimer = window.setTimeout(() => engineOff(onEnd), PLAY_SEC * 1000)
  a.onended = () => onEnd?.()
}

export function engineOff(onEnd?: () => void) {
  clearTimeout(stopTimer)
  if (!el || el.paused) { onEnd?.(); return }
  fade(0, 1600, () => { el?.pause(); onEnd?.() })
}
