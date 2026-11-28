/* Звук: сначала зажигание/запуск мотора (engine.mp3), затем фоновая песня (music.mp3) по кругу.
   Браузеры запрещают звук без действия пользователя — старт по кнопке «Кіру / Войти» или 🔊. */
const BASE = `${import.meta.env.BASE_URL}audio/`
const ENGINE_MAX_SEC = 8 // если запись мотора длинная — через столько секунд плавно переходим к песне
const ENGINE_VOL = 0.9
const MUSIC_VOL = 0.6

let engine: HTMLAudioElement | null = null
let music: HTMLAudioElement | null = null
let timer = 0
const rafs = new Map<HTMLAudioElement, number>()

function get() {
  if (!engine) {
    engine = new Audio(BASE + 'engine.mp3')
    engine.preload = 'auto'
  }
  if (!music) {
    music = new Audio(BASE + 'music.mp3')
    music.preload = 'metadata'
    music.loop = true
  }
  return { engine, music }
}

export function preloadEngine() {
  get().engine.load()
}

function fade(a: HTMLAudioElement, to: number, ms: number, done?: () => void) {
  cancelAnimationFrame(rafs.get(a) || 0)
  const from = a.volume
  const t0 = performance.now()
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / ms)
    a.volume = from + (to - from) * k
    if (k < 1) rafs.set(a, requestAnimationFrame(step))
    else done?.()
  }
  rafs.set(a, requestAnimationFrame(step))
}

function startMusic() {
  const { engine, music } = get()
  clearTimeout(timer)
  if (!engine.paused) fade(engine, 0, 1500, () => engine.pause())
  music.volume = 0
  music.play().then(() => fade(music, MUSIC_VOL, 2000)).catch(() => {})
}

export function engineOn(onFail?: () => void) {
  const { engine, music } = get()
  clearTimeout(timer)
  music.pause()
  music.load() // начинаем грузить песню, пока звучит мотор
  engine.currentTime = 0
  engine.volume = ENGINE_VOL
  engine.onended = startMusic
  engine.play()
    .then(() => { timer = window.setTimeout(startMusic, ENGINE_MAX_SEC * 1000) })
    .catch(() => { startMusic(); onFail?.() })
}

export function engineOff(onEnd?: () => void) {
  clearTimeout(timer)
  const { engine, music } = get()
  engine.onended = null
  let n = 0
  const done = () => { if (++n === 2) onEnd?.() }
  for (const a of [engine, music]) {
    if (a.paused) done()
    else fade(a, 0, 1200, () => { a.pause(); done() })
  }
}
