import gsap from 'gsap'
import { paintU } from './Car'
import { PAINTS } from '../content'
import { cfg, device, type PaintId } from '../store'

/* Смена материала кузова: световая волна от носа к корме */
export function choosePaint(id: PaintId) {
  const p = PAINTS[id]
  if (cfg.get().paint === id) return
  paintU.uColA.value.copy(paintU.uColB.value)
  paintU.uRA.value = paintU.uRB.value
  paintU.uMA.value = paintU.uMB.value
  paintU.uCA.value = paintU.uCB.value
  paintU.uColB.value.set(p.color)
  paintU.uRB.value = p.rough
  paintU.uMB.value = p.metal
  paintU.uCB.value = p.cc
  gsap.killTweensOf(paintU.uClick)
  paintU.uClick.value = 0
  gsap.to(paintU.uClick, { value: 1, duration: device.reduced ? 0.01 : 1.7, ease: 'power2.inOut' })
  cfg.set({ paint: id })
}
