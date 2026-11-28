import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { cfg, ui, useCfg, useUI, setLang, type PaintId } from '../store'
import { AMBIENTS, CONTACT, MATS, MENU, PAINTS, SCENES, SERVICES, UI, WORKS, waLink, type Tx } from '../content'
import { goTo, setScrollLocked } from '../timeline'
import { choosePaint } from '../scene/paint'
import { zoomRef } from '../scene/Experience'
import { engineOff, engineOn, preloadEngine } from './sound'

/* перевод */
function useT() {
  const lang = useUI((s) => s.lang)
  return (x: Tx) => x[lang]
}
const Html = ({ s }: { s: string }) => <span dangerouslySetInnerHTML={{ __html: s }} />

function LangSwitch({ big = false }: { big?: boolean }) {
  const lang = useUI((s) => s.lang)
  return (
    <div className={`lang ${big ? 'big' : ''}`} role="group" aria-label="Тіл / Язык">
      <button className={lang === 'kk' ? 'on' : ''} onClick={() => setLang('kk')}>ҚАЗ</button>
      <button className={lang === 'ru' ? 'on' : ''} onClick={() => setLang('ru')}>РУС</button>
    </div>
  )
}

/* ---------- Экран загрузки + вход (звук разрешается кликом) ---------- */
export function Loader() {
  const t = useT()
  const { progress } = useProgress()
  const loaded = useUI((s) => s.loaded)
  const entered = useUI((s) => s.entered)
  const [gone, setGone] = useState(false)
  useEffect(() => { preloadEngine() }, [])
  useEffect(() => {
    if (entered) { const tm = setTimeout(() => setGone(true), 900); return () => clearTimeout(tm) }
  }, [entered])
  if (gone) return null
  const p = Math.round(progress)
  const enter = (sound: boolean) => {
    if (sound) {
      ui.set({ sound: true })
      engineOn(() => ui.set({ sound: false }))
    }
    ui.set({ entered: true })
  }
  return (
    <div className={`loader ${entered ? 'out' : ''}`} aria-live="polite">
      <svg viewBox="0 0 600 180" className="loader-car" aria-hidden>
        <path
          pathLength={100}
          style={{ strokeDashoffset: 100 - p }}
          d="M20 140 L60 140 A38 38 0 0 1 136 140 L440 140 A38 38 0 0 1 516 140 L580 140 L578 112 Q572 96 540 90 L470 82 Q420 40 360 30 Q300 22 220 34 Q170 44 128 78 L60 90 Q28 96 22 118 Z M98 140 m-26 0 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0 M478 140 m-26 0 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0"
        />
      </svg>
      <div className="loader-row">
        <span className="brand-sm">CAR STYLE 04</span>
        <span className="mono">{String(p).padStart(3, '0')}%</span>
      </div>
      <div className="loader-bar"><i style={{ transform: `scaleX(${p / 100})` }} /></div>
      <div className={`gate ${loaded ? 'ready' : ''}`}>
        <LangSwitch big />
        <button className="btn-red enter" disabled={!loaded} onClick={() => enter(true)}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /></svg>
          {t(UI.enter)} <small>{t(UI.withSound)}</small>
        </button>
        <button className="link" disabled={!loaded} onClick={() => enter(false)}>{t(UI.mute)}</button>
      </div>
    </div>
  )
}

/* ---------- Шапка и меню ---------- */
function Header() {
  const t = useT()
  const open = useUI((s) => s.menuOpen)
  const sound = useUI((s) => s.sound)
  const toggleSound = () => {
    if (sound) { engineOff(); ui.set({ sound: false }) }
    else { ui.set({ sound: true }); engineOn(() => ui.set({ sound: false })) }
  }
  return (
    <>
      <header className="hdr chrome">
        <button className="logo" onClick={() => goTo('home')} aria-label="CAR STYLE 04">
          <b>CS</b><span>CAR STYLE <em>04</em></span>
        </button>
        <div className="hdr-r">
          <LangSwitch />
          <button className={`glass icon ${sound ? 'on' : ''}`} onClick={toggleSound} aria-pressed={sound} aria-label={t(UI.sound)}>
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />{sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d="M16 9l5 6m0-6-5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}</svg>
          </button>
          <a className="btn-red hide-sm" href={waLink(t(UI.waHello))} target="_blank" rel="noreferrer">{t(UI.book)}</a>
          <button className={`glass burger ${open ? 'x' : ''}`} onClick={() => ui.set({ menuOpen: !open })} aria-expanded={open} aria-label={t(UI.menu)}>
            <i /><i />
          </button>
        </div>
      </header>
      <nav className={`menu ${open ? 'open' : ''}`} aria-hidden={!open}>
        <ol>
          {MENU.map((m, i) => (
            <li key={m.scene}>
              <button onClick={() => goTo(m.scene)}><span className="mono">0{i + 1}</span>{t(m.label)}</button>
            </li>
          ))}
        </ol>
        <div className="menu-foot">
          <a href={waLink(t(UI.waHello))} target="_blank" rel="noreferrer">WhatsApp {CONTACT.phone}</a>
          <a href={CONTACT.instagram} target="_blank" rel="noreferrer">Instagram @car.style_04</a>
          <span>{t(CONTACT.city)} · {t(UI.delivery)}</span>
        </div>
      </nav>
    </>
  )
}

/* ---------- Вертикальный прогресс ---------- */
function Progress() {
  const t = useT()
  const p = useUI((s) => s.progress)
  const scene = useUI((s) => s.scene)
  return (
    <div className="prog chrome" aria-hidden>
      <div className="prog-line"><i style={{ transform: `scaleY(${p})` }} /></div>
      {SCENES.map((s, i) => (
        <button key={s.id} className={i === scene ? 'on' : i < scene ? 'past' : ''} style={{ top: `${(i / (SCENES.length - 1)) * 100}%` }} onClick={() => goTo(s.id)} tabIndex={-1}>
          <span>{t(s.label)}</span>
        </button>
      ))}
      <div className="prog-num mono">{String(scene + 1).padStart(2, '0')}<small>/09</small></div>
    </div>
  )
}

/* ---------- Подсказка скролла в центре: после интро и при бездействии ---------- */
function ScrollHint() {
  const t = useT()
  const introDone = useUI((s) => s.introDone)
  const mode = useUI((s) => s.mode)
  const scene = useUI((s) => s.scene)
  const menu = useUI((s) => s.menuOpen)
  const focus = useUI((s) => s.focus)
  const [idle, setIdle] = useState(true)
  useEffect(() => {
    let tm = 0
    const wake = () => {
      setIdle(false)
      clearTimeout(tm)
      tm = window.setTimeout(() => setIdle(true), 7000)
    }
    const evs = ['scroll', 'wheel', 'touchmove'] as const
    evs.forEach((e) => window.addEventListener(e, wake, { passive: true }))
    return () => { clearTimeout(tm); evs.forEach((e) => window.removeEventListener(e, wake)) }
  }, [])
  const show = introDone && idle && mode === 'tour' && scene < 8 && !menu && focus < 0
  const touch = window.matchMedia('(max-width: 820px)').matches
  return (
    <div className={`scroll-hint ${show ? 'show' : ''}`} aria-hidden={!show}>
      {touch ? (
        <svg viewBox="0 0 24 40" width="22" height="36" aria-hidden><rect x="6" y="2" width="12" height="20" rx="6" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle className="finger" cx="12" cy="16" r="3" fill="var(--red)" /></svg>
      ) : (
        <span className="mouse"><i /></span>
      )}
      <span>{t(touch ? UI.scrollTouch : UI.scrollDesk)}</span>
      <b className="chev" />
    </div>
  )
}

/* ---------- Тексты сцен ---------- */
function Badge({ ok }: { ok: boolean }) {
  const t = useT()
  return ok ? <span className="badge ok">{t(UI.service)}</span> : <span className="badge demo" title={t(UI.demoTitle)}>{t(UI.demo)}</span>
}

function Swatches({ label, items, value, onPick }: { label: string; items: { name: Tx; c: string }[]; value: string; onPick: (c: string) => void }) {
  const t = useT()
  return (
    <div className="sw">
      <span>{label}</span>
      <div>
        {items.map((it) => (
          <button key={it.c} className={value === it.c ? 'on' : ''} style={{ background: it.c }} title={t(it.name)} aria-label={t(it.name)} onClick={() => onPick(it.c)} />
        ))}
      </div>
    </div>
  )
}

function PaintChips({ compact = false }: { compact?: boolean }) {
  const t = useT()
  const paint = useCfg((s) => s.paint)
  return (
    <div className={`paints ${compact ? 'compact' : ''}`} role="radiogroup">
      {(Object.keys(PAINTS) as PaintId[]).map((id) => (
        <button key={id} role="radio" aria-checked={paint === id} className={paint === id ? 'on' : ''} onClick={() => choosePaint(id)} title={t(PAINTS[id].name)}>
          <i style={{ background: PAINTS[id].color }} className={id.includes('matte') || id.includes('satin') ? 'matte' : ''} />
          {!compact && <span>{t(PAINTS[id].name)}</span>}
        </button>
      ))}
    </div>
  )
}

function Copies() {
  const t = useT()
  const sv = (id: string) => SERVICES.find((s) => s.id === id)!
  const mat = useCfg((s) => s.mat)
  const amb = useCfg((s) => s.ambient)
  const tint = useCfg((s) => s.tint)
  return (
    <>
      <div className="intro">
        <h1 className="intro-logo">CAR STYLE <span>04</span></h1>
        <p className="intro-slogan">{t(UI.slogan)}</p>
      </div>

      <section className="copy left" data-copy="studio">
        <span className="kicker mono">{t(UI.studioKick)}</span>
        <h2><Html s={t(UI.studioH)} /></h2>
        <p>{t(UI.studioP)}</p>
        <div className="chips">{SERVICES.filter((s) => s.verified).map((s) => <span key={s.id} className={s.id === 'mats' ? 'main' : ''}>{t(s.title)}</span>)}</div>
      </section>

      <section className="copy right" data-copy="film">
        <span className="kicker mono">{t(UI.matsKick)}</span><Badge ok />
        <h2><Html s={t(UI.matsH)} /></h2>
        <p>{t(sv('mats').text)}</p>
        <Swatches label={t(UI.matsColor)} items={MATS} value={mat} onPick={(c) => cfg.set({ mat: c })} />
      </section>

      <section className="copy right" data-copy="tint">
        <span className="kicker mono">{t(UI.tintKick)}</span><Badge ok={false} />
        <h2><Html s={t(UI.tintH)} /></h2>
        <label className="range">
          <span>{t(UI.tintLabel)} <b className="mono">{Math.round(tint * 100)}%</b></span>
          <input type="range" min={0} max={1} step={0.01} value={tint} onChange={(e) => cfg.set({ tint: +e.target.value })} aria-label={t(UI.tintLabel)} />
        </label>
      </section>

      <section className="copy left" data-copy="color">
        <span className="kicker mono">{t(UI.colorKick)}</span><Badge ok={false} />
        <h2><Html s={t(UI.colorH)} /></h2>
        <PaintChips />
      </section>

      <section className="copy left low" data-copy="interior">
        <span className="kicker mono">{t(UI.intKick)}</span><Badge ok />
        <h2><Html s={t(UI.intH)} /></h2>
        <p>{t(sv('film').text)}</p>
        <Swatches label={t(UI.ambient)} items={AMBIENTS} value={amb} onPick={(c) => cfg.set({ ambient: c })} />
      </section>

      <section className="copy left top" data-copy="works">
        <span className="kicker mono">{t(UI.worksKick)}</span>
        <h2><Html s={t(UI.worksH)} /></h2>
        <p>{t(UI.worksP)}</p>
      </section>

      <section className="copy final" data-copy="final">
        <h2 className="final-logo">CAR STYLE <span>04</span></h2>
        <p className="final-slogan">{t(UI.slogan)}</p>
        <div className="final-btns">
          <a className="btn-red" href={waLink(t(UI.waHello))} target="_blank" rel="noreferrer">{t(UI.bookWa)}</a>
          <a className="glass btn" href={CONTACT.instagram} target="_blank" rel="noreferrer">Instagram</a>
          <a className="glass btn" href={`tel:+${CONTACT.wa}`}>{t(UI.call)} {CONTACT.phone}</a>
        </div>
        <button className="link top" onClick={() => goTo('home')}>{t(UI.toTop)}</button>
        <p className="credits">{t(UI.credits)}</p>
      </section>
    </>
  )
}

/* ---------- 07 Конфигуратор ---------- */
function Configurator() {
  const t = useT()
  const mode = useUI((s) => s.mode)
  const c = useCfg((s) => s)
  const [open, setOpen] = useState(!window.matchMedia('(max-width: 820px)').matches)
  const send = () => {
    const msg = [
      t(UI.waCfg),
      `• ${t(UI.body)}: ${t(PAINTS[c.paint].name)}`,
      `• ${t(UI.tint)}: ${Math.round(c.tint * 100)}%`,
      `• ${t(UI.cabin)}: ${t(AMBIENTS.find((a) => a.c === c.ambient)?.name ?? AMBIENTS[0].name)}`,
      `• ${t(MENU[1].label)}: ${t(MATS.find((m) => m.c === c.mat)?.name ?? MATS[0].name)}`,
      t(UI.waCar),
    ].join('\n')
    window.open(waLink(msg), '_blank')
  }
  return (
    <>
      <aside className={`cfg glass-panel ${mode === 'config' ? 'show' : ''} ${open ? '' : 'min'}`} aria-hidden={mode !== 'config'}>
        <div className="cfg-head">
          <span className="kicker mono">{t(UI.cfgKick)}</span>
          <button className="link" onClick={() => setOpen(!open)}>{open ? t(UI.collapse) : t(UI.open)}</button>
        </div>
        {open && (
          <>
            <Swatches label={t(UI.matsOur)} items={MATS} value={c.mat} onPick={(v) => cfg.set({ mat: v })} />
            <div className="cfg-row"><h4>{t(UI.body)}</h4><PaintChips compact /></div>
            <label className="range"><span>{t(UI.tint)} <b className="mono">{Math.round(c.tint * 100)}%</b></span>
              <input type="range" min={0} max={1} step={0.01} value={c.tint} onChange={(e) => cfg.set({ tint: +e.target.value })} /></label>
            <Swatches label={t(UI.cabin)} items={AMBIENTS} value={c.ambient} onPick={(v) => cfg.set({ ambient: v })} />
            <div className="toggles">
              <button className={c.lights ? 'on' : ''} onClick={() => cfg.set({ lights: !c.lights })}>{t(c.lights ? UI.lightsOn : UI.lightsOff)}</button>
              <button className={c.compare ? 'on' : ''} onClick={() => cfg.set({ compare: !c.compare })}>{t(c.compare ? UI.showingBefore : UI.compare)}</button>
            </div>
            <button className="btn-red wide" onClick={send}>{t(UI.sendWa)}</button>
          </>
        )}
        <p className="hint">{t(UI.rotate)}</p>
      </aside>
      <div className={`zoom ${mode === 'config' ? 'show' : ''}`}>
        <button className="glass icon" onClick={() => zoomRef.current(0.85)} aria-label={t(UI.zoomIn)}>+</button>
        <button className="glass icon" onClick={() => zoomRef.current(1.18)} aria-label={t(UI.zoomOut)}>−</button>
      </div>
    </>
  )
}

/* ---------- 08 Детали работы ---------- */
function WorkDetail() {
  const t = useT()
  const focus = useUI((s) => s.focus)
  const mode = useUI((s) => s.mode)
  const w = focus >= 0 ? WORKS[focus] : null
  useEffect(() => { setScrollLocked(!!w) }, [w])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && ui.set({ focus: -1 })
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  return (
    <>
      {mode === 'gallery' && !w && (
        <div className="work-pick chrome">
          {WORKS.map((x, i) => <button key={i} onClick={() => ui.set({ focus: i })}>{t(x.title)}</button>)}
        </div>
      )}
      <aside className={`work glass-panel ${w ? 'show' : ''}`} aria-hidden={!w}>
        {w && (
          <>
            <span className="kicker mono">{String(focus + 1).padStart(2, '0')} / {String(WORKS.length).padStart(2, '0')}</span>
            <h3>{t(w.title)}</h3>
            <span className="tag">{t(w.tag)}</span>
            <p>{t(w.text)}</p>
            <div className="ba">
              {w.before ? <img src={w.before} alt="" /> : <div className="ba-empty">{t(UI.noBefore)}</div>}
            </div>
            <div className="work-nav">
              <button className="glass" onClick={() => ui.set({ focus: (focus + WORKS.length - 1) % WORKS.length })} aria-label="←">←</button>
              <button className="glass" onClick={() => ui.set({ focus: (focus + 1) % WORKS.length })} aria-label="→">→</button>
              <button className="glass back" onClick={() => ui.set({ focus: -1 })}>{t(UI.back)}</button>
            </div>
          </>
        )}
      </aside>
    </>
  )
}

export default function Overlay() {
  const scene = useUI((s) => s.scene)
  const focus = useUI((s) => s.focus)
  return (
    <div className={`ui s${scene} ${focus >= 0 ? 'focused' : ''}`}>
      <Header />
      <Progress />
      <ScrollHint />
      <Copies />
      <Configurator />
      <WorkDetail />
    </div>
  )
}
