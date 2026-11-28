/* Синтезированный звук запуска двигателя (WebAudio, без внешних файлов).
   Запускается только по нажатию пользователя. */
let ctx: AudioContext | null = null
let idle: { stop: () => void } | null = null

export function engineOn() {
  ctx = ctx || new (window.AudioContext || (window as any).webkitAudioContext)()
  const c = ctx
  c.resume()
  const t = c.currentTime
  const master = c.createGain()
  master.gain.value = 0
  master.connect(c.destination)
  master.gain.linearRampToValueAtTime(0.32, t + 0.15)

  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 420
  lp.Q.value = 6
  lp.connect(master)

  // стартер: дребезг
  const starter = c.createOscillator()
  starter.type = 'square'
  starter.frequency.setValueAtTime(14, t)
  starter.frequency.linearRampToValueAtTime(22, t + 0.7)
  const sg = c.createGain()
  sg.gain.setValueAtTime(0.5, t)
  sg.gain.linearRampToValueAtTime(0, t + 0.8)
  starter.connect(sg).connect(lp)
  starter.start(t)
  starter.stop(t + 0.85)

  // мотор: две пилы + рычание
  const o1 = c.createOscillator()
  const o2 = c.createOscillator()
  o1.type = 'sawtooth'
  o2.type = 'sawtooth'
  const g = c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.9, t + 0.75)
  for (const [o, m] of [[o1, 1], [o2, 1.503]] as [OscillatorNode, number][]) {
    o.frequency.setValueAtTime(28 * m, t + 0.6)
    o.frequency.exponentialRampToValueAtTime(95 * m, t + 1.15) // перегазовка
    o.frequency.exponentialRampToValueAtTime(34 * m, t + 2.2) // холостой ход
    o.connect(g)
    o.start(t + 0.6)
  }
  g.connect(lp)
  lp.frequency.setValueAtTime(380, t)
  lp.frequency.linearRampToValueAtTime(1100, t + 1.15)
  lp.frequency.linearRampToValueAtTime(320, t + 2.4)

  // лёгкое «пыхтение» холостого хода
  const lfo = c.createOscillator()
  lfo.frequency.value = 7
  const lg = c.createGain()
  lg.gain.value = 0.25
  lfo.connect(lg).connect(g.gain)
  lfo.start(t + 1.5)

  idle = {
    stop: () => {
      const n = c.currentTime
      master.gain.cancelScheduledValues(n)
      master.gain.setValueAtTime(master.gain.value, n)
      master.gain.linearRampToValueAtTime(0, n + 0.6)
      setTimeout(() => { o1.stop(); o2.stop(); lfo.stop(); master.disconnect() }, 700)
    },
  }
}

export function engineOff() {
  idle?.stop()
  idle = null
}
