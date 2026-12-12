import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Art from './Art'
import { aiProjects, education, experience, marquee, profile, projects, skillGroups, stats, whyHire } from './data'
import './App.css'

const sections = [
  ['about', 'About'], ['experience', 'Quests'], ['projects', 'Projects'],
  ['ai', 'AI Lab'], ['skills', 'Skills'], ['play', 'Arcade'], ['contact', 'Contact'],
]

// A project shows under its own category and any listed in `also`
const inCategory = (c) => (p) => c === 'All' || p.category === c || p.also?.includes(c)
const colors = (p) => ({ '--a': p.accent[0], '--b': p.accent[1] })
const pad = (n) => String(n).padStart(2, '0')

function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in')
          io.unobserve(e.target)
        }
      }),
      { threshold: 0.05 },
    )
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

function CountUp({ to, decimals = 0, suffix = '' }) {
  const ref = useRef(null)
  const [v, setV] = useState(0)
  useEffect(() => {
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const start = performance.now()
      const tick = (now) => {
        const t = Math.min(1, (now - start) / 900)
        setV(to * (1 - Math.pow(1 - t, 3)))
        if (t < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    })
    io.observe(ref.current)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [to])
  return <span ref={ref}>{v.toFixed(decimals)}{suffix}</span>
}

function Header() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  const bar = useRef(null)

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    sections.forEach(([id]) => io.observe(document.getElementById(id)))
    return () => io.disconnect()
  }, [])

  // Written straight to the DOM so scrolling never re-renders the page
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement
      bar.current.style.transform = `scaleX(${h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)})`
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const key = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open])

  return (
    <header className="top">
      <nav className="wrap top-bar" aria-label="Main navigation">
        <a className="brand" href="#top">AKS<i /></a>
        <div className={`links ${open ? 'open' : ''}`}>
          {sections.map(([id, label]) => (
            <a key={id} href={`#${id}`} className={active === id ? 'on' : ''} onClick={() => setOpen(false)}>{label}</a>
          ))}
        </div>
        <a className="btn small lime" href={`mailto:${profile.email}`}>Hire me</a>
        <button className="menu" aria-expanded={open} aria-label="Toggle navigation" onClick={() => setOpen(!open)}>{open ? '✕' : '☰'}</button>
      </nav>
      <div className="progress"><i ref={bar} /></div>
    </header>
  )
}

function ProjectDetails({ p, index, total, onStep, onClose }) {
  const closeRef = useRef(null)

  // Lock the page while open, then give focus back to whatever opened it
  useEffect(() => {
    const opener = document.activeElement
    closeRef.current.focus()
    document.body.classList.add('locked')
    return () => {
      document.body.classList.remove('locked')
      opener?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onStep(-1)
      if (e.key === 'ArrowRight') onStep(1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose, onStep])

  // Rendered on <body> so the fixed header cannot cover it
  return createPortal(
    <div className="modal" onClick={onClose}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={p.title} style={colors(p)} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span className="pixel">CARTRIDGE {index + 1} / {total}</span>
          <button ref={closeRef} className="close" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <h3>{p.title}</h3>
          <p className="soft">{p.subtitle}</p>
          <div className="screen-art"><Art kind={p.art} /></div>
          <p>{p.description}</p>
          <ul className="ticks">{p.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
          <div className="chips">{p.tags.map((t) => <span key={t}>{t}</span>)}</div>
          <div className="modal-nav">
            <button className="btn small" onClick={() => onStep(-1)}>← Previous</button>
            <button className="btn small" onClick={() => onStep(1)}>Next →</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

// Opens a project and steps through `list` with prev / next
function useViewer(list) {
  const [open, setOpen] = useState(null)
  const close = useCallback(() => setOpen(null), [])
  const step = useCallback(
    (dir) => setOpen((cur) => list[(list.indexOf(cur) + dir + list.length) % list.length]),
    [list],
  )
  const viewer = open && <ProjectDetails p={open} index={list.indexOf(open)} total={list.length} onStep={step} onClose={close} />
  return [setOpen, viewer]
}

function Console() {
  const [i, setI] = useState(0)
  const [show, viewer] = useViewer(projects)
  const p = projects[i]
  const move = (d) => setI((n) => (n + d + projects.length) % projects.length)

  return (
    <div className="console" style={colors(p)}>
      <div className="console-screen">
        <div className="screen-bar pixel"><span>NOW PLAYING</span><span>{pad(i + 1)}/{pad(projects.length)}</span></div>
        <div className="screen-body" key={p.title} aria-live="polite">
          <Art kind={p.art} />
          <h2>{p.title}</h2>
          <p>{p.subtitle}</p>
        </div>
      </div>
      <p className="console-name pixel" aria-hidden="true">ADESH·BOY</p>
      <div className="controls">
        <div className="dpad">
          <button className="left" aria-label="Previous project" onClick={() => move(-1)}>◀</button>
          <button className="right" aria-label="Next project" onClick={() => move(1)}>▶</button>
          <i aria-hidden="true" />
        </div>
        <div className="ab">
          <button aria-label="Next project" onClick={() => move(1)}>B</button>
          <button aria-label={`Open ${p.title}`} onClick={() => show(p)}>A</button>
        </div>
      </div>
      <p className="hint">◀ ▶ browse projects · A opens details</p>
      {viewer}
    </div>
  )
}

function Hero() {
  return (
    <section className="hero" id="top">
      <div className="wrap hero-grid">
        <div>
          <p className="status"><i /> Open to work · {profile.location}</p>
          <h1>
            <span>Adesh</span>
            <span className="outline">Kumar</span>
            <span className="name-last">Shrivastva</span>
          </h1>
          <p className="role">{profile.roles[0]} — web, mobile &amp; AI</p>
          <p className="lead">{profile.intro}</p>
          <div className="actions">
            <a className="btn lime" href="#projects">See my work</a>
            <a className="btn" href="#contact">Get in touch</a>
          </div>
        </div>
        <Console />
      </div>
    </section>
  )
}

function Ticker() {
  const items = [...marquee, ...marquee]
  return (
    <div className="ticker" aria-hidden="true">
      <div>{items.map((m, i) => <span key={i}>{m}<em>✦</em></span>)}</div>
    </div>
  )
}

function Head({ level, title, sub }) {
  return (
    <div className="head reveal">
      <span className="pixel">LEVEL {level}</span>
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
    </div>
  )
}

function About() {
  return (
    <section id="about" className="section">
      <div className="wrap">
        <Head level="1" title="About me" />
        <p className="statement reveal">
          Full stack web and mobile developer with <mark>2.6+ years</mark> shipping production software
          for banking, FMCG, government and healthcare.
        </p>
        <div className="about-grid">
          <p className="soft reveal">
            I care about the unglamorous parts that make software dependable: role-based access,
            validation, audit trails, query performance and clean state management — then wrapping
            them in interfaces people enjoy using, on the web and on Android &amp; iOS (React Native).
          </p>
          <div className="edu reveal">
            <span className="pixel">EDUCATION</span>
            <strong>{education.school}</strong>
            <p>{education.degree}</p>
            <small>{education.period} · {education.place}</small>
          </div>
        </div>
        <div className="stats">
          {stats.map((s) => (
            <div className="stat reveal" key={s.label}>
              <strong><CountUp {...s} /></strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
        <div className="why">
          {whyHire.map((w, i) => (
            <div className="why-card reveal" key={w.title}>
              <span className="pixel">{pad(i + 1)}</span>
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
  return (
    <section id="experience" className="section paper">
      <div className="wrap">
        <Head level="2" title="Quest log" sub="Where I've worked." />
        <ol className="quests">
          {experience.map((j, i) => (
            <li className="quest reveal" key={j.company}>
              <div className="quest-when">
                <span className={`badge pixel ${i === 0 ? 'live' : ''}`}>{i === 0 ? 'ACTIVE' : 'CLEARED'}</span>
                <b>{j.period}</b>
                <small>{j.place}</small>
              </div>
              <div className="quest-card">
                <h3>{j.company}</h3>
                <p className="quest-role">{j.role}</p>
                <ul className="ticks">{j.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Projects() {
  const cats = ['All', ...new Set(projects.map((p) => p.category))]
  const [cat, setCat] = useState('All')
  const list = projects.filter(inCategory(cat))
  const [show, viewer] = useViewer(list)

  return (
    <section id="projects" className="section">
      <div className="wrap">
        <Head level="3" title="Projects" sub="Pick a cartridge to see the details." />
        <div className="filters" role="group" aria-label="Filter projects">
          {cats.map((c) => (
            <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}<sup>{projects.filter(inCategory(c)).length}</sup></button>
          ))}
        </div>
        <div className="carts">
          {list.map((p) => (
            <article className="cart" key={p.title} style={colors(p)}>
              <div className="grip" aria-hidden="true" />
              <div className="label">
                <small className="pixel">{p.category}</small>
                <Art kind={p.art} />
              </div>
              <h3><button onClick={() => show(p)}>{p.title}</button></h3>
              <p className="soft">{p.subtitle}</p>
              <div className="chips">{p.tags.slice(0, 4).map((t) => <span key={t}>{t}</span>)}</div>
            </article>
          ))}
        </div>
      </div>
      {viewer}
    </section>
  )
}

function AiLab() {
  return (
    <section id="ai" className="section violet">
      <div className="wrap">
        <Head level="4" title="AI Lab & Games" sub="AI products, a chatbot and a game I've built." />
        <div className="lab">
          {aiProjects.map((p) => (
            <article className="bot reveal" key={p.title} style={colors(p)}>
              <Art kind={p.art} />
              <small className="pixel">{p.kind}</small>
              <h3>{p.title}</h3>
              <p>{p.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function Skills() {
  return (
    <section id="skills" className="section">
      <div className="wrap">
        <Head level="5" title="Inventory" sub="The tools I work with." />
        <div className="inventory">
          {skillGroups.map((g) => (
            <div className="bag reveal" key={g.name} style={{ '--c': g.color }}>
              <h3>{g.name}<span className="pixel">×{g.items.length}</span></h3>
              <div className="items">{g.items.map((s) => <span key={s}>{s}</span>)}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function BugHunt() {
  const [state, setState] = useState('idle')
  const [score, setScore] = useState(0)
  const [time, setTime] = useState(20)
  const [bugs, setBugs] = useState([])
  const [best, setBest] = useState(() => {
    try { return Number(localStorage.getItem('bug-best')) || 0 } catch { return 0 }
  })
  const uid = useRef(0)
  const scoreRef = useRef(0)

  const start = () => {
    scoreRef.current = 0
    setScore(0)
    setTime(20)
    setBugs([])
    setState('play')
  }

  useEffect(() => {
    if (state !== 'play') return
    let left = 20
    const spawn = setInterval(() => {
      const b = { id: ++uid.current, x: 6 + Math.random() * 84, y: 10 + Math.random() * 74, e: ['🐛', '🪲', '🦗', '🐞'][Math.floor(Math.random() * 4)] }
      setBugs((l) => [...l.slice(-5), b])
      setTimeout(() => setBugs((l) => l.filter((x) => x.id !== b.id)), 1500)
    }, 520)
    const clock = setInterval(() => {
      left -= 1
      setTime(left)
      if (left > 0) return
      setBugs([])
      setState('over')
      if (scoreRef.current > best) {
        setBest(scoreRef.current)
        try { localStorage.setItem('bug-best', String(scoreRef.current)) } catch { /* storage unavailable */ }
      }
    }, 1000)
    return () => { clearInterval(spawn); clearInterval(clock) }
  }, [state, best])

  const squash = (id) => {
    setBugs((l) => l.filter((b) => b.id !== id))
    scoreRef.current += 1
    setScore(scoreRef.current)
  }

  return (
    <section id="play" className="section paper">
      <div className="wrap">
        <Head level="6" title="Bug Hunt" sub="A quick break: squash as many bugs as you can in 20 seconds." />
        <div className="arena reveal">
          <div className="arena-bar pixel">
            <span>SCORE {pad(score)}</span>
            <span>TIME {pad(Math.max(time, 0))}</span>
            <span>BEST {pad(best)}</span>
          </div>
          <div className="field">
            {state === 'play' && bugs.map((b) => (
              <button key={b.id} className="bug" style={{ left: `${b.x}%`, top: `${b.y}%` }} aria-label="Squash bug" onPointerDown={() => squash(b.id)}>{b.e}</button>
            ))}
            {state !== 'play' && (
              <div className="field-msg">
                {state === 'over' && <p className="pixel">{score} BUGS SQUASHED</p>}
                <button className="btn lime" onClick={start}>{state === 'over' ? 'Play again' : 'Start game'}</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function Contact() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard unavailable: the mailto link still works */ }
  }
  return (
    <section id="contact" className="section">
      <div className="wrap">
        <div className="cta reveal">
          <span className="pixel">FINAL LEVEL</span>
          <h2>Let’s build<br />something.</h2>
          <p>Have a project, role or idea? Drop me a message, I reply fast.</p>
          <a className="mail" href={`mailto:${profile.email}`}>{profile.email}</a>
          <div className="actions">
            <button className="btn dark" onClick={copy} aria-live="polite">{copied ? 'Copied ✓' : 'Copy email'}</button>
            <a className="btn" href={`tel:${profile.phone.replace(/-/g, '')}`}>{profile.phone}</a>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function App() {
  useReveal()
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Ticker />
        <About />
        <Experience />
        <Projects />
        <AiLab />
        <Skills />
        <BugHunt />
        <Contact />
      </main>
      <footer className="wrap footer">
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <a href="#top">Back to top ↑</a>
      </footer>
    </>
  )
}
