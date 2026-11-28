import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { cfg, ui, useCfg, useUI, device, type PaintId } from '../store'
import { AMBIENTS, CONTACT, MATS, MENU, PAINTS, SCENES, SERVICES, WORKS, waLink } from '../content'
import { goTo, setScrollLocked } from '../timeline'
import { choosePaint } from '../scene/paint'
import { zoomRef } from '../scene/Experience'
import { engineOff, engineOn } from './sound'

/* ---------- Экран загрузки ---------- */
export function Loader() {
  const { progress } = useProgress()
  const loaded = useUI((s) => s.loaded)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (loaded) { const t = setTimeout(() => setGone(true), 900); return () => clearTimeout(t) }
  }, [loaded])
  if (gone) return null
  const p = Math.round(progress)
  return (
    <div className={`loader ${loaded ? 'out' : ''}`} aria-live="polite">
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
    </div>
  )
}

/* ---------- Шапка и меню ---------- */
function Header() {
  const open = useUI((s) => s.menuOpen)
  const sound = useUI((s) => s.sound)
  const toggleSound = () => {
    if (sound) engineOff()
    else engineOn()
    ui.set({ sound: !sound })
  }
  return (
    <>
      <header className="hdr chrome">
        <button className="logo" onClick={() => goTo('home')} aria-label="CAR STYLE 04 — в начало">
          <b>CS</b><span>CAR STYLE <em>04</em></span>
        </button>
        <div className="hdr-r">
          <button className={`glass icon ${sound ? 'on' : ''}`} onClick={toggleSound} aria-pressed={sound} aria-label="Звук двигателя">
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />{sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d="M16 9l5 6m0-6-5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}</svg>
          </button>
          <a className="btn-red hide-sm" href={waLink('Здравствуйте! Хочу записаться в CAR STYLE 04.')} target="_blank" rel="noreferrer">Записаться</a>
          <button className={`glass burger ${open ? 'x' : ''}`} onClick={() => ui.set({ menuOpen: !open })} aria-expanded={open} aria-label="Меню">
            <i /><i />
          </button>
        </div>
      </header>
      <nav className={`menu ${open ? 'open' : ''}`} aria-hidden={!open}>
        <ol>
          {MENU.map((m, i) => (
            <li key={m.label}>
              <button onClick={() => goTo(m.scene)}><span className="mono">0{i + 1}</span>{m.label}</button>
            </li>
          ))}
        </ol>
        <div className="menu-foot">
          <a href={waLink('Здравствуйте!')} target="_blank" rel="noreferrer">WhatsApp {CONTACT.phone}</a>
          <a href={CONTACT.instagram} target="_blank" rel="noreferrer">Instagram @car.style_04</a>
          <span>{CONTACT.city} · доставка по Казахстану</span>
        </div>
      </nav>
    </>
  )
}

/* ---------- Вертикальный прогресс ---------- */
function Progress() {
  const p = useUI((s) => s.progress)
  const scene = useUI((s) => s.scene)
  return (
    <div className="prog chrome" aria-hidden>
      <div className="prog-line"><i style={{ transform: `scaleY(${p})` }} /></div>
      {SCENES.map((s, i) => (
        <button key={s.id} className={i === scene ? 'on' : i < scene ? 'past' : ''} style={{ top: `${(i / (SCENES.length - 1)) * 100}%` }} onClick={() => goTo(s.id)} tabIndex={-1}>
          <span>{s.label}</span>
        </button>
      ))}
      <div className="prog-num mono">{String(scene + 1).padStart(2, '0')}<small>/09</small></div>
    </div>
  )
}

/* ---------- Подсказка скролла в центре: после интро и при бездействии ---------- */
function ScrollHint() {
  const introDone = useUI((s) => s.introDone)
  const mode = useUI((s) => s.mode)
  const scene = useUI((s) => s.scene)
  const menu = useUI((s) => s.menuOpen)
  const focus = useUI((s) => s.focus)
  const [idle, setIdle] = useState(true)
  useEffect(() => {
    let t = 0
    const wake = () => {
      setIdle(false)
      clearTimeout(t)
      t = window.setTimeout(() => setIdle(true), 7000)
    }
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('wheel', wake, { passive: true })
    window.addEventListener('touchmove', wake, { passive: true })
    return () => {
      clearTimeout(t)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('wheel', wake)
      window.removeEventListener('touchmove', wake)
    }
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
      <span>{touch ? 'Проведите вверх' : 'Листайте вниз'}</span>
      <b className="chev" />
    </div>
  )
}

/* ---------- Тексты сцен ---------- */
function Badge({ ok }: { ok: boolean }) {
  return ok ? <span className="badge ok">Услуга студии</span> : <span className="badge demo" title="Услуги нет в профиле Instagram — требует подтверждения студией">Демо · уточняется</span>
}
function Copies() {
  const sv = (id: string) => SERVICES.find((s) => s.id === id)!
  return (
    <>
      <div className="intro">
        <h1 className="intro-logo">CAR STYLE <span>04</span></h1>
        <p className="intro-slogan">Твой автомобиль. Твой стиль.</p>
      </div>

      <section className="copy left" data-copy="studio">
        <span className="kicker mono">02 · Студия</span>
        <h2>Собственное<br />производство</h2>
        <p>7 лет опыта. Крой по заводским лекалам — 100% точная посадка. Доставка по Казахстану бесплатно.</p>
        <div className="chips">{SERVICES.filter((s) => s.verified).map((s) => <span key={s.id}>{s.title}</span>)}</div>
      </section>
      <section className="copy right" data-copy="film">
        <span className="kicker mono">03 · Защита кузова</span><Badge ok={sv('film').verified} />
        <h2>Невидимая<br />броня</h2>
        <p>{sv('film').text}</p>
      </section>
      <TintCopy />
      <ColorCopy />
      <section className="copy left low" data-copy="interior">
        <span className="kicker mono">06 · Салон</span><Badge ok />
        <h2>Салон —<br />наша стихия</h2>
        <p>Поликы 3D / 10D / 360, авточехлы и накидки на панель — шьём под вашу модель.</p>
        <Swatches label="Подсветка" items={AMBIENTS} value={useCfg((s) => s.ambient)} onPick={(c) => cfg.set({ ambient: c })} />
      </section>
      <section className="copy left top" data-copy="works">
        <span className="kicker mono">08 · Наши работы</span>
        <h2>Выставка<br />работ</h2>
        <p>Нажмите на панель, чтобы рассмотреть работу. Фото — из профиля @car.style_04.</p>
      </section>
      <Final />
    </>
  )
}

function TintCopy() {
  const tint = useCfg((s) => s.tint)
  return (
    <section className="copy right" data-copy="tint">
      <span className="kicker mono">04 · Тонировка</span><Badge ok={false} />
      <h2>Свет под<br />контролем</h2>
      <label className="range">
        <span>Затемнение <b className="mono">{Math.round(tint * 100)}%</b></span>
        <input type="range" min={0} max={1} step={0.01} value={tint} onChange={(e) => cfg.set({ tint: +e.target.value })} aria-label="Затемнение стёкол" />
      </label>
    </section>
  )
}

function PaintChips({ compact = false }: { compact?: boolean }) {
  const paint = useCfg((s) => s.paint)
  return (
    <div className={`paints ${compact ? 'compact' : ''}`} role="radiogroup" aria-label="Материал кузова">
      {(Object.keys(PAINTS) as PaintId[]).map((id) => (
        <button key={id} role="radio" aria-checked={paint === id} className={paint === id ? 'on' : ''} onClick={() => choosePaint(id)} title={PAINTS[id].name}>
          <i style={{ background: PAINTS[id].color }} className={id.includes('matte') || id.includes('satin') ? 'matte' : ''} />
          {!compact && <span>{PAINTS[id].name}</span>}
        </button>
      ))}
    </div>
  )
}

function ColorCopy() {
  return (
    <section className="copy left" data-copy="color">
      <span className="kicker mono">05 · Преображение</span><Badge ok={false} />
      <h2>Новый цвет<br />за одну волну</h2>
      <PaintChips />
    </section>
  )
}

function Swatches({ label, items, value, onPick }: { label: string; items: { name: string; c: string }[]; value: string; onPick: (c: string) => void }) {
  return (
    <div className="sw">
      <span>{label}</span>
      <div>
        {items.map((it) => (
          <button key={it.c} className={value === it.c ? 'on' : ''} style={{ background: it.c }} title={it.name} aria-label={it.name} onClick={() => onPick(it.c)} />
        ))}
      </div>
    </div>
  )
}

/* ---------- 07 Конфигуратор ---------- */
function Configurator() {
  const mode = useUI((s) => s.mode)
  const c = useCfg((s) => s)
  const [open, setOpen] = useState(!device.mobile)
  const send = () => {
    const t = [
      'Здравствуйте! Моя конфигурация CAR STYLE 04:',
      `• Кузов: ${PAINTS[c.paint].name}`,
      `• Тонировка: ${Math.round(c.tint * 100)}%`,
      `• Подсветка салона: ${AMBIENTS.find((a) => a.c === c.ambient)?.name ?? c.ambient}`,
      `• Поликы: ${MATS.find((m) => m.c === c.mat)?.name ?? c.mat}`,
      'Моё авто: ',
    ].join('\n')
    window.open(waLink(t), '_blank')
  }
  return (
    <>
    <aside className={`cfg glass-panel ${mode === 'config' ? 'show' : ''} ${open ? '' : 'min'}`} aria-hidden={mode !== 'config'}>
      <div className="cfg-head">
        <span className="kicker mono">07 · Конфигуратор</span>
        <button className="link" onClick={() => setOpen(!open)}>{open ? 'Свернуть' : 'Открыть'}</button>
      </div>
      {open && (
        <>
          <div className="cfg-row"><h4>Кузов</h4><PaintChips compact /></div>
          <label className="range"><span>Тонировка <b className="mono">{Math.round(c.tint * 100)}%</b></span>
            <input type="range" min={0} max={1} step={0.01} value={c.tint} onChange={(e) => cfg.set({ tint: +e.target.value })} /></label>
          <Swatches label="Подсветка салона" items={AMBIENTS} value={c.ambient} onPick={(v) => cfg.set({ ambient: v })} />
          <Swatches label="Поликы (наш продукт)" items={MATS} value={c.mat} onPick={(v) => cfg.set({ mat: v })} />
          <div className="toggles">
            <button className={c.lights ? 'on' : ''} onClick={() => cfg.set({ lights: !c.lights })}>Фары {c.lights ? 'вкл' : 'выкл'}</button>
            <button className={c.compare ? 'on' : ''} onClick={() => cfg.set({ compare: !c.compare })}>{c.compare ? 'Показано: ДО' : 'До / После'}</button>
          </div>
          <button className="btn-red wide" onClick={send}>Отправить в WhatsApp</button>
        </>
      )}
      <p className="hint">Вращайте авто пальцем или мышью</p>
    </aside>
    <div className={`zoom ${mode === 'config' ? 'show' : ''}`}>
      <button className="glass icon" onClick={() => zoomRef.current(0.85)} aria-label="Приблизить">+</button>
      <button className="glass icon" onClick={() => zoomRef.current(1.18)} aria-label="Отдалить">−</button>
    </div>
    </>
  )
}

/* ---------- 08 Детали работы ---------- */
function WorkDetail() {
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
          {WORKS.map((x, i) => <button key={i} onClick={() => ui.set({ focus: i })}>{x.title}</button>)}
        </div>
      )}
      <aside className={`work glass-panel ${w ? 'show' : ''}`} aria-hidden={!w}>
        {w && (
          <>
            <span className="kicker mono">{String(focus + 1).padStart(2, '0')} / {String(WORKS.length).padStart(2, '0')}</span>
            <h3>{w.title}</h3>
            <span className="tag">{w.tag}</span>
            <p>{w.text}</p>
            <div className="ba">
              {w.before ? <img src={w.before} alt="До" /> : <div className="ba-empty">Сравнение «до / после» появится, когда студия пришлёт парные фото</div>}
            </div>
            <div className="work-nav">
              <button className="glass" onClick={() => ui.set({ focus: (focus + WORKS.length - 1) % WORKS.length })} aria-label="Предыдущая">←</button>
              <button className="glass" onClick={() => ui.set({ focus: (focus + 1) % WORKS.length })} aria-label="Следующая">→</button>
              <button className="glass back" onClick={() => ui.set({ focus: -1 })}>Вернуться в зал</button>
            </div>
          </>
        )}
      </aside>
    </>
  )
}

function Final() {
  return (
    <section className="copy final" data-copy="final">
      <h2 className="final-logo">CAR STYLE <span>04</span></h2>
      <p className="final-slogan">Твой автомобиль. Твой стиль.</p>
      <div className="final-btns">
        <a className="btn-red" href={waLink('Здравствуйте! Хочу записаться в CAR STYLE 04.')} target="_blank" rel="noreferrer">Записаться в WhatsApp</a>
        <a className="glass btn" href={CONTACT.instagram} target="_blank" rel="noreferrer">Instagram</a>
        <a className="glass btn" href={`tel:+${CONTACT.wa}`}>Позвонить {CONTACT.phone}</a>
      </div>
      <button className="link top" onClick={() => goTo('home')}>↑ В начало</button>
      <p className="credits">3D-модель: «Car Concept», Eric Chadwick / DGG, CC-BY 4.0 · Фото: @car.style_04</p>
    </section>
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
