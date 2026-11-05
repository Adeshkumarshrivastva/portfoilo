import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { attributes, education, experience, marquee, orbit, profile, projects, skillGroups, stats, whyHire } from './data'
import './App.css'

const sections = ['about', 'experience', 'projects', 'skills', 'play', 'contact']

const ACHIEVEMENTS = {
  start: { icon: '🎮', title: 'Player One Ready', text: 'Pressed START like a pro.' },
  about: { icon: '🧙', title: 'Know Your Hero', text: 'Opened the character sheet.' },
  experience: { icon: '📜', title: 'Quest Log Opened', text: 'Read the career story so far.' },
  projects: { icon: '🗺️', title: 'Mission Select', text: 'Browsing the shipped levels.' },
  skills: { icon: '🎒', title: 'Loot Collected', text: 'Inspected the full inventory.' },
  contact: { icon: '👑', title: 'Final Stage', text: 'Reached the end. Say hi!' },
  bugs: { icon: '🐛', title: 'Bug Slayer', text: 'Squashed 10+ bugs in one run.' },
  konami: { icon: '🕹️', title: 'Cheat Code Master', text: '↑↑↓↓←→←→ B A' },
}
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

/* ---------- sound (8-bit beeps, off by default) ---------- */
let audio
const SFX = {
  hover: [[880, 0.03, 'square', 0.015]],
  click: [[520, 0.07, 'square', 0.04]],
  coin: [[988, 0.07, 'square', 0.05], [1319, 0.18, 'square', 0.05]],
  win: [[523, 0.1, 'square', 0.05], [659, 0.1, 'square', 0.05], [784, 0.1, 'square', 0.05], [1047, 0.25, 'square', 0.05]],
  hit: [[300, 0.06, 'sawtooth', 0.05]],
}
function playSfx(name) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)()
    let t = audio.currentTime
    SFX[name].forEach(([f, d, type, vol]) => {
      const o = audio.createOscillator()
      const g = audio.createGain()
      o.type = type
      o.frequency.value = f
      g.gain.setValueAtTime(vol, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + d)
      o.connect(g).connect(audio.destination)
      o.start(t)
      o.stop(t + d)
      t += d * 0.9
    })
  } catch { /* audio unavailable */ }
}

const GameContext = createContext({ sfx: () => {}, unlock: () => {} })
const useGame = () => useContext(GameContext)

/* ---------- hooks ---------- */
function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in')
          io.unobserve(e.target)
        }
      }),
      { threshold: 0.12 },
    )
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

function useActiveSection() {
  const [active, setActive] = useState('')
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    sections.forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])
  return active
}

function usePointer() {
  useEffect(() => {
    const root = document.documentElement
    let raf = 0
    const move = (e) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        root.style.setProperty('--px', `${e.clientX}px`)
        root.style.setProperty('--py', `${e.clientY}px`)
      })
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])
}

function useScrollProgress() {
  const [p, setP] = useState(0)
  useEffect(() => {
    const on = () => {
      const h = document.documentElement
      setP(h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight))
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return p
}

/* ---------- ambient background: drifting pixel stars ---------- */
function StarField() {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    const ctx = c.getContext('2d')
    const colors = ['#00f0ff', '#ff2bd6', '#b6ff3c', '#ffd23f', '#ffffff']
    let w = 0, h = 0, raf = 0, stars = []
    const resize = () => {
      w = c.width = window.innerWidth
      h = c.height = window.innerHeight
      stars = Array.from({ length: Math.min(90, Math.floor(w / 14)) }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        s: Math.random() < 0.2 ? 3 : 2, v: 0.15 + Math.random() * 0.5,
        c: colors[Math.floor(Math.random() * colors.length)], a: 0.3 + Math.random() * 0.6,
      }))
    }
    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      for (const s of stars) {
        s.y -= s.v
        if (s.y < -4) { s.y = h + 4; s.x = Math.random() * w }
        ctx.globalAlpha = s.a
        ctx.fillStyle = s.c
        ctx.fillRect(s.x | 0, s.y | 0, s.s, s.s)
      }
      raf = requestAnimationFrame(draw)
    }
    resize()
    draw()
    window.addEventListener('resize', resize)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize) }
  }, [])
  return <canvas ref={ref} className="stars" aria-hidden="true" />
}

/* ---------- small components ---------- */
function Typewriter({ words }) {
  const [i, setI] = useState(0)
  const [text, setText] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const word = words[i]
    const done = !deleting && text === word
    const delay = done ? 1600 : deleting ? 30 : 65
    const t = setTimeout(() => {
      if (done) setDeleting(true)
      else if (deleting && text === '') {
        setDeleting(false)
        setI((i + 1) % words.length)
      } else setText(word.slice(0, text.length + (deleting ? -1 : 1)))
    }, delay)
    return () => clearTimeout(t)
  }, [text, deleting, i, words])

  return <span>{text}<i className="caret" /></span>
}

function CountUp({ to, decimals = 0, suffix = '' }) {
  const ref = useRef(null)
  const [v, setV] = useState(0)
  useEffect(() => {
    const el = ref.current
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const start = performance.now()
      const tick = (now) => {
        const t = Math.min(1, (now - start) / 1400)
        setV(to * (1 - Math.pow(1 - t, 3)))
        if (t < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [to])
  return <span ref={ref}>{v.toFixed(decimals)}{suffix}</span>
}

function Tilt({ children, className = '', style, onClick }) {
  const ref = useRef(null)
  const onMove = (e) => {
    const el = ref.current
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--rx', `${(0.5 - y) * 8}deg`)
    el.style.setProperty('--ry', `${(x - 0.5) * 10}deg`)
    el.style.setProperty('--mx', `${x * 100}%`)
    el.style.setProperty('--my', `${y * 100}%`)
  }
  const onLeave = () => {
    ref.current.style.setProperty('--rx', '0deg')
    ref.current.style.setProperty('--ry', '0deg')
  }
  return (
    <div
      ref={ref}
      className={`tilt ${className}`}
      style={style}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onClick={onClick}
      onKeyDown={onClick && ((e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick()))}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {children}
    </div>
  )
}

const Glitch = ({ text }) => <span className="glitch" data-text={text}>{text}</span>

/* abstract UI mockups used as mission art */
function Art({ kind }) {
  const bars = [38, 62, 46, 80, 58, 92, 70]
  return (
    <svg className="art" viewBox="0 0 320 150" aria-hidden="true">
      <rect x="1" y="1" width="318" height="148" rx="4" className="a-bg" />
      <rect x="9" y="10" width="7" height="7" className="a-dot" /><rect x="21" y="10" width="7" height="7" className="a-dot" /><rect x="33" y="10" width="7" height="7" className="a-dot" />
      {kind === 'dash' && <>
        <rect x="16" y="30" width="62" height="34" rx="3" className="a-box" /><rect x="86" y="30" width="62" height="34" rx="3" className="a-box" /><rect x="156" y="30" width="62" height="34" rx="3" className="a-box" />
        {bars.map((h, i) => <rect key={'b' + i} x={20 + i * 22} y={134 - h * 0.7} width="14" height={h * 0.7} rx="2" className="a-bar" style={{ '--i': i }} />)}
        <path d="M180 126 L205 100 L228 112 L256 78 L284 90 L304 60" className="a-line" />
      </>}
      {kind === 'people' && <>
        {[0, 1, 2].map((i) => <g key={i}><circle cx={44 + i * 90} cy="62" r="16" className="a-box" /><rect x={20 + i * 90} y="88" width="48" height="8" rx="2" className="a-bar" /><rect x={26 + i * 90} y="104" width="36" height="6" rx="2" className="a-box" /></g>)}
        <path d="M20 132 L300 132" className="a-line" />
      </>}
      {kind === 'table' && <>
        <rect x="16" y="30" width="288" height="14" rx="3" className="a-bar" />
        {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x="16" y={52 + i * 18} width="288" height="12" rx="3" className="a-box" /><rect x="22" y={55 + i * 18} width={50 + ((i * 37) % 70)} height="6" rx="2" className="a-bar" /><rect x="236" y={55 + i * 18} width="30" height="6" rx="2" className="a-line-f" /></g>)}
      </>}
      {kind === 'cards' && <>
        {[0, 1, 2, 3].map((i) => <g key={i}><rect x={16 + (i % 2) * 148} y={30 + Math.floor(i / 2) * 58} width="140" height="50" rx="4" className="a-box" /><rect x={26 + (i % 2) * 148} y={40 + Math.floor(i / 2) * 58} width="60" height="7" rx="2" className="a-bar" /><rect x={26 + (i % 2) * 148} y={56 + Math.floor(i / 2) * 58} width="90" height="6" rx="2" className="a-line-f" /></g>)}
      </>}
      {kind === 'flow' && <>
        {[0, 1, 2].map((i) => <g key={i}><rect x={20 + i * 100} y="56" width="80" height="40" rx="4" className="a-box" /><rect x={30 + i * 100} y="70" width="40" height="7" rx="2" className="a-bar" />{i < 2 && <path d={`M${100 + i * 100} 76 L${120 + i * 100} 76`} className="a-line" />}</g>)}
        <rect x="20" y="112" width="280" height="8" rx="2" className="a-box" /><rect x="20" y="112" width="170" height="8" rx="2" className="a-bar" />
      </>}
      {kind === 'phone' && <>
        {[0, 1].map((i) => <g key={i}>
          <rect x={70 + i * 110} y={i ? 26 : 22} width="80" height="118" rx="8" className="a-box" />
          <rect x={80 + i * 110} y={i ? 40 : 36} width="60" height="8" rx="2" className="a-bar" />
          <rect x={80 + i * 110} y={i ? 56 : 52} width="60" height="30" rx="3" className="a-line-f" />
          <rect x={80 + i * 110} y={i ? 94 : 90} width="40" height="6" rx="2" className="a-bar" />
          <rect x={80 + i * 110} y={i ? 106 : 102} width="52" height="6" rx="2" className="a-box" />
        </g>)}
      </>}
      {kind === 'shop' && <>
        {[0, 1, 2, 3].map((i) => <g key={i}><rect x={16 + i * 74} y="30" width="66" height="60" rx="4" className="a-box" /><rect x={16 + i * 74} y="98" width="44" height="6" rx="2" className="a-bar" /><rect x={16 + i * 74} y="110" width="26" height="6" rx="2" className="a-line-f" /></g>)}
        <rect x="16" y="128" width="90" height="14" rx="3" className="a-bar" />
      </>}
    </svg>
  )
}

/* ---------- boot / press start ---------- */
const BOOT_LOG = [
  'BIOS check ............ OK',
  'Loading React 19 ....... OK',
  'Mounting Node.js API ... OK',
  'Syncing MongoDB + MySQL  OK',
  'Equipping loot ......... OK',
  'Player 1 detected ...... OK',
]

function Boot({ onDone }) {
  const [p, setP] = useState(0)
  const ready = p >= 100

  useEffect(() => {
    document.body.classList.add('locked')
    return () => document.body.classList.remove('locked')
  }, [])

  useEffect(() => {
    if (ready) return
    const t = setInterval(() => setP((v) => Math.min(100, v + Math.random() * 10 + 4)), 130)
    return () => clearInterval(t)
  }, [ready])

  useEffect(() => {
    if (!ready) return
    const key = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onDone()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [ready, onDone])

  return (
    <div className="boot" role="dialog" aria-label="Loading portfolio">
      <div className="boot-inner">
        <p className="px boot-logo"><span>ADESH</span>.EXE</p>
        <pre className="mono boot-log">{BOOT_LOG.slice(0, Math.ceil((p / 100) * BOOT_LOG.length)).join('\n')}</pre>
        <div className="boot-bar"><i style={{ width: `${p}%` }} /></div>
        <p className="px boot-pct">{Math.floor(p)}%</p>
        {ready && (
          <button className="px press-start" autoFocus onClick={onDone}>▶ PRESS START</button>
        )}
        <p className="mono boot-hint">{ready ? 'click or press ENTER' : 'loading assets…'}</p>
      </div>
    </div>
  )
}

/* ---------- HUD / nav ---------- */
function Hud({ active, progress, sound, setSound, trophies }) {
  const { sfx } = useGame()
  const [open, setOpen] = useState(false)
  const level = 1 + Math.floor(progress * 98)

  return (
    <header className="hud">
      <div className="xp-track"><i style={{ transform: `scaleX(${progress})` }} /></div>
      <nav className="hud-bar" aria-label="Main navigation">
        <a className="brand px" href="#top" onClick={() => sfx('click')}><b>A</b>KS</a>
        <div className={`hud-links ${open ? 'open' : ''}`}>
          {sections.map((s, i) => (
            <a key={s} href={`#${s}`} className={active === s ? 'active' : ''} onMouseEnter={() => sfx('hover')} onClick={() => { setOpen(false); sfx('click') }}>
              <span className="mono">0{i + 1}</span> {s === 'play' ? 'arcade' : s}
            </a>
          ))}
        </div>
        <div className="hud-stats">
          <span className="lvl px">LVL {String(level).padStart(2, '0')}</span>
          <span className="trophy" title="Achievements">🏆 {trophies}/{Object.keys(ACHIEVEMENTS).length}</span>
          <button className={`snd ${sound ? 'on' : ''}`} aria-pressed={sound} aria-label="Toggle sound effects" onClick={() => setSound(!sound)}>{sound ? '🔊' : '🔇'}</button>
          <button className="menu-toggle" aria-expanded={open} aria-label="Toggle navigation" onClick={() => setOpen(!open)}>{open ? '✕' : '☰'}</button>
        </div>
      </nav>
    </header>
  )
}

function Toasts({ list }) {
  return (
    <div className="toasts" aria-live="polite">
      {list.map((t) => (
        <div className="toast" key={t.uid}>
          <span className="t-icon">{t.icon}</span>
          <div>
            <small className="px">ACHIEVEMENT UNLOCKED</small>
            <b>{t.title}</b>
            <span>{t.text}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------- sections ---------- */
function Hero() {
  const { sfx } = useGame()
  return (
    <section className="hero" id="top">
      <div className="sun" aria-hidden="true" />
      <svg className="mountains" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 220 L0 150 L90 110 L170 150 L270 70 L370 140 L460 100 L560 160 L680 60 L790 150 L880 105 L980 165 L1090 80 L1190 150 L1290 100 L1440 160 L1440 220 Z" />
        <path className="m2" d="M0 220 L0 185 L120 150 L230 190 L350 140 L470 195 L600 150 L720 200 L850 145 L980 195 L1110 150 L1240 195 L1350 160 L1440 190 L1440 220 Z" />
      </svg>
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="tag px"><i /> PLAYER 1 · READY</p>
          <h1>
            <span className="hello px">HELLO WORLD, I'M</span>
            <Glitch text="ADESH KUMAR" />
            <Glitch text="SHRIVASTVA" />
          </h1>
          <p className="role mono">&gt; CLASS: <Typewriter words={profile.roles} /></p>
          <p className="lead">{profile.intro}</p>
          <div className="actions">
            <a className="btn btn-primary px" href="#projects" onMouseEnter={() => sfx('hover')} onClick={() => sfx('coin')}>▶ START QUEST</a>
            <a className="btn btn-ghost px" href={`mailto:${profile.email}`} onMouseEnter={() => sfx('hover')} onClick={() => sfx('click')}>HIRE PLAYER</a>
          </div>
          <div className="hero-meta mono">
            <span>📍 {profile.location}</span>
            <span>⚡ 2.6+ yrs · 10+ levels cleared</span>
          </div>
        </div>

        <div className="hero-visual">
          <Tilt className="player-card">
            <div className="pc-head">
              <div className="avatar"><span className="px">AK</span></div>
              <div>
                <small className="px">PLAYER 1</small>
                <h3>Adesh K. S.</h3>
                <span className="mono">Class: Full Stack Mage</span>
              </div>
            </div>
            <div className="bars">
              {[['HP', 'Reliability', 100, 'var(--lime)'], ['MP', 'Creativity', 88, 'var(--cyan)'], ['XP', 'Shipping', 92, 'var(--gold)']].map(([k, n, v, c]) => (
                <div className="bar" key={k}>
                  <span className="px">{k}</span>
                  <div className="bar-track"><i style={{ '--v': `${v}%`, '--c': c }} /></div>
                  <em className="mono">{n}</em>
                </div>
              ))}
            </div>
            <div className="equip mono">
              {orbit.map((o) => <span key={o.label} style={{ '--c': o.color }}><i />{o.label}</span>)}
            </div>
          </Tilt>
          <div className="float f1 px">+100 XP</div>
          <div className="float f2 px">COMBO x3</div>
          <div className="float f3 px">NEW ITEM!</div>
        </div>
      </div>
      <a className="scroll-cue px" href="#about">SCROLL ▼</a>
    </section>
  )
}

function Marquee() {
  const items = [...marquee, ...marquee]
  return (
    <div className="marquee" aria-hidden="true">
      <div className="track">{items.map((m, i) => <span key={i}>{m}<em>◆</em></span>)}</div>
    </div>
  )
}

function SectionHead({ stage, title, sub }) {
  return (
    <div className="section-head reveal">
      <span className="px stage">STAGE {stage}</span>
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
    </div>
  )
}

function About() {
  return (
    <section id="about" className="section">
      <div className="container">
        <SectionHead stage="01" title="Character Sheet" sub="Origin story, stats and special abilities." />
        <div className="about-grid">
          <div className="panel reveal">
            <p className="big">
              Full stack web <b>and mobile</b> developer with <b>2.6+ years</b> shipping production software
              for banking, FMCG, government and healthcare clients.
            </p>
            <p className="muted">
              I care about the unglamorous parts that make software dependable: role-based access,
              validation, audit trails, query performance and clean state management — then wrapping
              them in interfaces people enjoy using, on the web and on Android &amp; iOS phones (React Native).
            </p>
            <div className="attrs">
              {attributes.map((a, i) => (
                <div className="attr" key={a.label}>
                  <div><span>{a.label}</span><b className="px">{a.value}</b></div>
                  <div className="bar-track"><i style={{ '--v': `${a.value}%`, '--c': a.color, '--d': `${i * 120}ms` }} /></div>
                </div>
              ))}
            </div>
            <div className="edu">
              <span className="px">🎓 TRAINING ACADEMY</span>
              <strong>{education.school}</strong>
              <p>{education.degree}</p>
              <small className="mono">{education.period} · {education.place}</small>
            </div>
          </div>
          <div className="stats">
            {stats.map((s, i) => (
              <Tilt className="stat reveal" style={{ '--d': `${i * 80}ms` }} key={s.label}>
                <strong className="px"><CountUp {...s} /></strong>
                <span>{s.label}</span>
              </Tilt>
            ))}
          </div>
        </div>

        <h3 className="sub-title px reveal">★ SPECIAL ABILITIES</h3>
        <div className="why">
          {whyHire.map((w, i) => (
            <div className="why-card panel reveal" key={w.title} style={{ '--d': `${i * 80}ms` }}>
              <span className="why-icon">{w.icon}</span>
              <h3>{w.title}</h3>
              <p>{w.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Experience() {
  const { sfx } = useGame()
  const [sel, setSel] = useState(0)
  const job = experience[sel]
  return (
    <section id="experience" className="section alt">
      <div className="container">
        <SectionHead stage="02" title="Quest Log" sub="Campaigns I've fought through so far." />
        <div className="xp panel reveal">
          <div className="xp-tabs" role="tablist">
            {experience.map((j, i) => (
              <button key={j.company} role="tab" aria-selected={sel === i} className={sel === i ? 'on' : ''} onMouseEnter={() => sfx('hover')} onClick={() => { setSel(i); sfx('click') }}>
                <small className="px">{i === 0 ? 'ACTIVE QUEST' : '✔ COMPLETED'}</small>
                <b>{j.company}</b>
                <small className="mono">{j.period}</small>
              </button>
            ))}
          </div>
          <div className="xp-panel" key={job.company}>
            <h3>{job.role}</h3>
            <p className="at">@ {job.company}</p>
            <p className="mono place">{job.period} · {job.place}</p>
            <ul>{job.points.map((p, i) => <li key={p}><span className="px">OBJ {i + 1}</span>{p}</li>)}</ul>
          </div>
        </div>
      </div>
    </section>
  )
}

const rarityOf = (p) => (['Positive Mind Care', 'Mobile'].includes(p.category) ? 'legendary' : ['Enterprise', 'Banking', 'Government'].includes(p.category) ? 'epic' : 'rare')

function Mission({ p, index, onClose }) {
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    document.body.classList.add('locked')
    return () => {
      window.removeEventListener('keydown', key)
      document.body.classList.remove('locked')
    }
  }, [onClose])

  return (
    <div className="modal" onClick={onClose}>
      <div className={`modal-card panel rarity-${rarityOf(p)}`} role="dialog" aria-modal="true" aria-label={p.title} style={{ '--a': p.accent[0], '--b': p.accent[1] }} onClick={(e) => e.stopPropagation()}>
        <button className="close px" aria-label="Close" onClick={onClose}>✕</button>
        <small className="px">MISSION BRIEFING · STAGE {String(index + 1).padStart(2, '0')}</small>
        <h3>{p.title}</h3>
        <p className="sub">{p.subtitle}</p>
        <div className="card-art"><Art kind={p.art} /></div>
        <p>{p.description}</p>
        <h4 className="px">OBJECTIVES</h4>
        <ul className="hl">{p.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
        <h4 className="px">LOADOUT</h4>
        <div className="tags">{p.tags.map((t) => <span key={t}>{t}</span>)}</div>
        <p className="reward px">REWARD: SHIPPED TO PRODUCTION ✔</p>
      </div>
    </div>
  )
}

function Projects() {
  const { sfx } = useGame()
  const cats = ['All', ...new Set(projects.map((p) => p.category))]
  const [cat, setCat] = useState('All')
  const [open, setOpen] = useState(null)
  const list = cat === 'All' ? projects : projects.filter((p) => p.category === cat)
  const close = useCallback(() => setOpen(null), [])

  return (
    <section id="projects" className="section">
      <div className="container">
        <SectionHead stage="03" title="Mission Select" sub="Click any level to open its briefing." />
        <div className="filters reveal" role="tablist" aria-label="World select">
          {cats.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} className={cat === c ? 'on' : ''} onMouseEnter={() => sfx('hover')} onClick={() => { setCat(c); sfx('click') }}>{c}</button>
          ))}
        </div>
        <div className="cards">
          {list.map((p) => (
            <Tilt
              className={`card rarity-${rarityOf(p)}`}
              key={p.title}
              style={{ '--a': p.accent[0], '--b': p.accent[1] }}
              onClick={() => { setOpen(p); sfx('coin') }}
            >
              <span className="badge px">{rarityOf(p)}</span>
              <div className="card-art"><Art kind={p.art} /></div>
              <div className="card-body">
                <small className="px">STAGE {String(projects.indexOf(p) + 1).padStart(2, '0')} · {p.category}</small>
                <h3>{p.title}</h3>
                <p className="sub">{p.subtitle}</p>
                <div className="tags">{p.tags.slice(0, 4).map((t) => <span key={t}>{t}</span>)}</div>
                <span className="play px">▶ OPEN BRIEFING</span>
              </div>
            </Tilt>
          ))}
        </div>
      </div>
      {open && <Mission p={open} index={projects.indexOf(open)} onClose={close} />}
    </section>
  )
}

function Skills() {
  const { sfx } = useGame()
  const [g, setG] = useState(0)
  const group = skillGroups[g]
  const tiers = ['common', 'rare', 'epic', 'legendary']
  return (
    <section id="skills" className="section alt">
      <div className="container">
        <SectionHead stage="04" title="Inventory" sub="Gear equipped and ready for the next boss." />
        <div className="inv panel reveal">
          <div className="inv-tabs" role="tablist">
            {skillGroups.map((s, i) => (
              <button key={s.name} role="tab" aria-selected={g === i} className={g === i ? 'on' : ''} onMouseEnter={() => sfx('hover')} onClick={() => { setG(i); sfx('click') }}>{s.name}</button>
            ))}
          </div>
          <div className="slots" key={group.name}>
            {group.items.map((s, i) => (
              <div className={`slot ${tiers[(i * 7 + g) % tiers.length]}`} key={s} style={{ '--i': i }} onMouseEnter={() => sfx('hover')}>
                <span className="mono ico">{s.replace(/[^A-Za-z0-9+#]/g, '').slice(0, 2)}</span>
                <b>{s}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function BugHunt() {
  const { sfx, unlock } = useGame()
  const [state, setState] = useState('idle')
  const [score, setScore] = useState(0)
  const [time, setTime] = useState(20)
  const [bugs, setBugs] = useState([])
  const [best, setBest] = useState(() => {
    try { return Number(localStorage.getItem('bug-best')) || 0 } catch { return 0 }
  })
  const uid = useRef(0)

  const start = () => {
    setScore(0)
    setTime(20)
    setBugs([])
    setState('play')
    sfx('coin')
  }

  useEffect(() => {
    if (state !== 'play') return
    const spawn = setInterval(() => {
      const b = { id: ++uid.current, x: 6 + Math.random() * 84, y: 10 + Math.random() * 74, e: ['🐛', '🪲', '🦗', '🐞'][Math.floor(Math.random() * 4)] }
      setBugs((l) => [...l.slice(-5), b])
      setTimeout(() => setBugs((l) => l.filter((x) => x.id !== b.id)), 1500)
    }, 520)
    const clock = setInterval(() => setTime((t) => t - 1), 1000)
    return () => { clearInterval(spawn); clearInterval(clock) }
  }, [state])

  useEffect(() => {
    if (state !== 'play' || time > 0) return
    setState('over')
    setBugs([])
    if (score > best) {
      setBest(score)
      try { localStorage.setItem('bug-best', String(score)) } catch { /* storage unavailable */ }
    }
    if (score >= 10) { unlock('bugs'); sfx('win') }
  }, [time, state, score, best, unlock, sfx])

  const squash = (id) => {
    setBugs((l) => l.filter((b) => b.id !== id))
    setScore((s) => s + 1)
    sfx('hit')
  }

  return (
    <section id="play" className="section">
      <div className="container">
        <SectionHead stage="05" title="Arcade: Bug Hunt" sub="I fix bugs for a living. Prove you can squash them too — 20 seconds, go!" />
        <div className="arena panel reveal">
          <div className="arena-hud px">
            <span>SCORE {String(score).padStart(2, '0')}</span>
            <span>TIME {String(Math.max(time, 0)).padStart(2, '0')}</span>
            <span>BEST {String(best).padStart(2, '0')}</span>
          </div>
          <div className="field">
            {state === 'play' && bugs.map((b) => (
              <button key={b.id} className="bug" style={{ left: `${b.x}%`, top: `${b.y}%` }} aria-label="Squash bug" onPointerDown={() => squash(b.id)}>{b.e}</button>
            ))}
            {state !== 'play' && (
              <div className="field-msg">
                {state === 'over' && <p className="px">{score >= 10 ? 'YOU WIN! BUG SLAYER' : 'GAME OVER'} — {score} SQUASHED</p>}
                <button className="btn btn-primary px" onClick={start}>{state === 'over' ? '↻ PLAY AGAIN' : '▶ START GAME'}</button>
                <small className="mono">psst… try the Konami code: ↑ ↑ ↓ ↓ ← → ← → B A</small>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function Contact() {
  const { sfx } = useGame()
  const [count, setCount] = useState(9)
  useEffect(() => {
    const t = setInterval(() => setCount((c) => (c <= 0 ? 9 : c - 1)), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <section id="contact" className="section">
      <div className="container">
        <div className="cta panel reveal">
          <span className="px stage">FINAL STAGE · 06</span>
          <h2 className="continue px">CONTINUE? <b>{count}</b></h2>
          <p>Have a project, role or idea? Insert a coin — my inbox is open and I reply fast.</p>
          <div className="actions center">
            <a className="btn btn-primary px" href={`mailto:${profile.email}`} onMouseEnter={() => sfx('hover')} onClick={() => sfx('coin')}>🪙 {profile.email}</a>
            <a className="btn btn-ghost px" href={`tel:${profile.phone.replace(/-/g, '')}`} onMouseEnter={() => sfx('hover')} onClick={() => sfx('click')}>☎ {profile.phone}</a>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- app ---------- */
export default function App() {
  const [booted, setBooted] = useState(() => {
    try { return sessionStorage.getItem('booted') === '1' } catch { return false }
  })
  const [sound, setSound] = useState(false)
  const [unlocked, setUnlocked] = useState([])
  const [toasts, setToasts] = useState([])
  const soundRef = useRef(false)
  const unlockedRef = useRef(new Set())
  const active = useActiveSection()
  const progress = useScrollProgress()
  useReveal()
  usePointer()

  useEffect(() => { soundRef.current = sound }, [sound])

  const sfx = useCallback((name) => { if (soundRef.current) playSfx(name) }, [])
  const unlock = useCallback((id) => {
    if (unlockedRef.current.has(id)) return
    unlockedRef.current.add(id)
    setUnlocked([...unlockedRef.current])
    const uid = `${id}-${Date.now()}`
    setToasts((l) => [...l, { uid, ...ACHIEVEMENTS[id] }])
    setTimeout(() => setToasts((l) => l.filter((t) => t.uid !== uid)), 4200)
    if (soundRef.current) playSfx('win')
  }, [])

  const start = useCallback(() => {
    try { sessionStorage.setItem('booted', '1') } catch { /* storage unavailable */ }
    setBooted(true)
    setTimeout(() => unlock('start'), 500)
  }, [unlock])

  useEffect(() => {
    if (booted && active && ACHIEVEMENTS[active]) unlock(active)
  }, [active, booted, unlock])

  // Konami code easter egg
  useEffect(() => {
    let i = 0
    let timer
    const key = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      i = k === KONAMI[i] ? i + 1 : k === KONAMI[0] ? 1 : 0
      if (i === KONAMI.length) {
        i = 0
        document.documentElement.classList.add('rainbow')
        clearTimeout(timer)
        timer = setTimeout(() => document.documentElement.classList.remove('rainbow'), 9000)
        unlock('konami')
      }
    }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); clearTimeout(timer) }
  }, [unlock])

  return (
    <GameContext.Provider value={{ sfx, unlock }}>
      {!booted && <Boot onDone={start} />}
      <div className="aurora" aria-hidden="true"><i /><i /><i /><i /></div>
      <StarField />
      <div className="floor" aria-hidden="true" />
      <div className="scanlines" aria-hidden="true" />
      <div className="spotlight" aria-hidden="true" />
      <div className="reticle" aria-hidden="true" />
      <Hud active={active} progress={progress} sound={sound} setSound={(v) => { setSound(v); soundRef.current = v; if (v) playSfx('coin') }} trophies={unlocked.length} />
      <Toasts list={toasts} />
      <main>
        <Hero />
        <Marquee />
        <About />
        <Experience />
        <Projects />
        <Skills />
        <BugHunt />
        <Contact />
      </main>
      <footer className="footer">
        <div className="container">
          <span className="px">© {new Date().getFullYear()} {profile.name}</span>
          <span className="mono">GAME DESIGN: React + Vite · THANKS FOR PLAYING ♥</span>
        </div>
      </footer>
    </GameContext.Provider>
  )
}
