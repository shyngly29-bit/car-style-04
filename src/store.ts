import { useSyncExternalStore } from 'react'

/* ---------- Мини-стор (без зависимостей) ---------- */
type L = () => void
function createStore<T extends object>(init: T) {
  let s = init
  const ls = new Set<L>()
  return {
    get: () => s,
    set: (p: Partial<T>) => {
      s = { ...s, ...p }
      ls.forEach((l) => l())
    },
    sub: (l: L) => {
      ls.add(l)
      return () => ls.delete(l)
    },
  }
}

export type PaintId = 'gloss-black' | 'matte-black' | 'silver' | 'burgundy' | 'navy' | 'emerald' | 'satin-grey'

function savedLang(): 'kk' | 'ru' {
  try {
    const l = localStorage.getItem('cs04-lang')
    if (l === 'kk' || l === 'ru') return l
  } catch {}
  return 'kk'
}

export const ui = createStore({
  lang: savedLang(),
  entered: false, // пользователь нажал «Войти» (нужно для звука)
  loaded: false,
  introDone: false,
  scene: 0, // 0..8 — активная сцена путешествия
  progress: 0,
  menuOpen: false,
  mode: 'tour' as 'tour' | 'config' | 'gallery',
  focus: -1, // выбранная работа в галерее
  sound: false,
})

export const cfg = createStore({
  paint: 'gloss-black' as PaintId,
  tint: 0.25, // лёгкое заводское затемнение стёкол (тонировку как услугу убрали)
  ambient: '#d71932',
  lights: true,
  compare: false, // «до» — заводское состояние
  mat: '#5a0d16', // цвет поликов 360 (главный продукт студии)
  seat: '#2a1a14',
})

export function useUI<U>(sel: (s: ReturnType<typeof ui.get>) => U) {
  return useSyncExternalStore(ui.sub, () => sel(ui.get()))
}
export function useCfg<U>(sel: (s: ReturnType<typeof cfg.get>) => U) {
  return useSyncExternalStore(cfg.sub, () => sel(cfg.get()))
}

/* ---------- Значения, которые двигает скролл-таймлайн (читаются в useFrame) ---------- */
export const S = {
  // камера
  px: 0, py: 0.95, pz: 7.2,
  tx: 0, ty: 0.75, tz: 0,
  fov: 32,
  // автомобиль
  carZ: -1.6,
  wheelSpin: 0,
  door: 0,
  // свет / студия
  drl: 0, head: 0, reveal: 0, tail: 0,
  leds: 0, env: 0.03,
  cabin: 0,
  // эффекты
  film: 0, // не используется (плёнка только в салоне)
  ifilm: 0, // бронеплёнка салона 0..1
  mats: 0, // акцент на поликах 360
  tintP: 0, // доля тонировки (умножается на cfg.tint)
  wave: 0, // цветовая волна 0..1
  gallery: 0, // свечение панелей
  exit: 0,
}

/* Флаги устройства */
const mm = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches
export const device = {
  mobile: mm('(max-width: 820px)') || mm('(pointer: coarse)'),
  reduced: mm('(prefers-reduced-motion: reduce)'),
  weak:
    typeof navigator !== 'undefined' &&
    ((navigator.hardwareConcurrency || 8) <= 4 || ((navigator as any).deviceMemory || 8) <= 3),
}

export function setLang(l: 'kk' | 'ru') {
  ui.set({ lang: l })
  document.documentElement.lang = l
  try { localStorage.setItem('cs04-lang', l) } catch {}
}
