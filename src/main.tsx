import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpRight,
  ChevronDown,
  Menu,
  X,
  PackageSearch,
  Plus,
  Plane,
  Truck,
  Ship,
  Boxes,
  MapPinCheck,
  Calculator,
} from 'lucide-react'
import { modes, services } from './logistics'
import { publicAsset } from './assets'
import { Dialog, TrackingForm, type View, type Open } from './Dialogs'
import Network from './Network'
import Parcel from './Parcel'
import { Overview, Fleet, Industries } from './Sections'
import { useSmoothScroll } from './motion'
import './style.css'
import './journey.css'
import { Bento, Stories, SiteFooter } from './Showcase'
import './showcase.css'

const Cargo = lazy(async () => {
  const module = import('./Cargo')
  await document.fonts.load('800 56px "Inter Variable"')
  return module
})
const links = {
  'Our network': 'network',
  Fleet: 'fleet',
  Industries: 'industries',
  'How it works': 'process',
  Stories: 'stories',
}
const icons = { Road: Truck, Ocean: Ship, Air: Plane }
const process = [
  {
    title: 'Choose your route',
    copy: 'Select your origin, destination, and shipment weight. Compare transport options to find a price and transit time that fit.',
    icon: Calculator,
  },
  {
    title: 'Prepare for pickup',
    copy: 'Pack and label each item. Have your packing list and commercial invoice ready for the carrier and customs team.',
    icon: Boxes,
  },
  {
    title: 'Follow the delivery',
    copy: 'Use your tracking number to check each milestone from collection to arrival at the destination.',
    icon: MapPinCheck,
  },
]
const questions = [
  [
    'Which freight service should I choose?',
    'Road works well for short distances within Europe. Ocean is best for larger loads with flexible deadlines. Air is the fastest option for urgent goods.',
  ],
  [
    'How do I track a shipment?',
    'Open Track shipment and enter your tracking number. This demo includes three sample IDs. Try VLT-240817 to follow an ocean shipment from Singapore to Mombasa.',
  ],
  [
    'What’s included in a freight estimate?',
    'The calculator uses your chosen hubs, freight type, and weight to estimate transit time and transport cost in USD. The rates are illustrative. Customs duties, local delivery, and insurance are excluded.',
  ],
  [
    'Can I book a shipment here?',
    'Veltra is a demonstration site. You can compare routes, calculate estimates, and explore example shipments. Live bookings and payments are unavailable.',
  ],
]

function Logo() {
  return (
    <a className="logo" href="#home" aria-label="Veltra home">
      <img src={publicAsset('veltra.svg')} alt="" />
      Veltra
    </a>
  )
}

function Header({ open }: { open: Open }) {
  const [menu, setMenu] = useState(false),
    [dropdown, setDropdown] = useState(false)
  const header = useRef<HTMLElement>(null)
  function hide() {
    setMenu(false)
    setDropdown(false)
  }
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) hide()
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  return (
    <header
      ref={header}
      onClick={(e) => {
        if ((e.target as Element).closest('a,button:not(.menu,.drop)')) hide()
      }}
    >
      <div className="wrap head">
        <Logo />
        <nav className={menu ? 'open' : ''} aria-label="Main">
          <div className="service-menu">
            <button
              className="drop"
              aria-expanded={dropdown}
              onClick={() => setDropdown(!dropdown)}
            >
              Services <ChevronDown size={15} />
            </button>
            {dropdown && (
              <div className="dropdown">
                {modes.map((mode) => {
                  const Icon = icons[mode]
                  return (
                    <button key={mode} onClick={() => open({ type: 'detail', mode })}>
                      <Icon size={19} />
                      {services[mode].title}
                    </button>
                  )
                })}
                <a href="#services">
                  View all services <ArrowUpRight size={16} />
                </a>
              </div>
            )}
          </div>
          {Object.entries(links).map(([label, id]) => (
            <a key={id} href={'#' + id}>
              {label}
            </a>
          ))}
        </nav>
        <div className="actions">
          <button
            className="find"
            onClick={() => open({ type: 'track', id: '' })}
            aria-label="Track shipment"
          >
            <PackageSearch size={19} />
            <span>Track shipment</span>
          </button>
          <button className="btn dark" onClick={() => open({ type: 'quote', mode: 'Road' })}>
            Get a quote <ArrowUpRight size={17} />
          </button>
          <button
            className="menu"
            aria-label="Navigation menu"
            aria-expanded={menu}
            onClick={() => {
              setMenu(!menu)
              setDropdown(false)
            }}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}

function App() {
  const [view, open] = useState<View | null>(null)
  useSmoothScroll(!!view)
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('seen')
            io.unobserve(e.target)
          }
        })
      },
      { threshold: 0.09 },
    )
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el))
    const cards = document.getElementById('services')!
    const sea = document.querySelector<HTMLElement>('.seascape')!
    let frame = 0
    function parallax() {
      frame = 0
      const top = cards.getBoundingClientRect().top
      const ship = sea.getBoundingClientRect()
      if (top < innerHeight && top > -cards.offsetHeight)
        cards.style.setProperty('--offset', Math.max(-5.5, (top / innerHeight - 0.5) * 9) + '%')
      if (ship.bottom > 0 && ship.top < innerHeight)
        sea.style.setProperty('--drift', (0.5 - ship.top / innerHeight) * 6 + '%')
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(parallax)
    }
    parallax()
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      io.disconnect()
      window.removeEventListener('scroll', schedule)
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <div id="home">
      <Header open={open} />
      <main>
        <section className="hero wrap">
          <div className="intro">
            <div className="eyebrow">
              <i />
              Global freight network
            </div>
            <h1>
              Logistics
              <br />
              in motion<span>.</span>
            </h1>
            <p>
              Road, ocean, and air freight in one place. Reliable shipping from pickup to delivery.
            </p>
            <TrackingForm open={open} />
          </div>
          <div className="scene">
            <div className="shadow" />
            <Suspense fallback={null}>
              <Cargo />
            </Suspense>
          </div>
        </section>
        <section className="wrap cards" id="services" aria-label="Freight services">
          {modes.map((mode) => (
            <button key={mode} className="card" onClick={() => open({ type: 'detail', mode })}>
              <img alt="" src={publicAsset(mode.toLowerCase() + '.webp')} />
              <span className="card-label">{services[mode].title}</span>
              <span className="arrow">
                <ArrowUpRight size={21} />
              </span>
            </button>
          ))}
        </section>
        <Overview />
        <Network />
        <Fleet open={open} />
        <Bento open={open} />
        <Industries open={open} />
        <section id="process" className="process wrap split">
          <div className="sticky reveal">
            <div className="eyebrow">How it works</div>
            <h2>
              From pickup
              <br />
              to delivery<span>.</span>
            </h2>
            <Parcel />
          </div>
          <div>
            {process.map(({ title, copy, icon: Icon }, i) => (
              <article key={title} className="step reveal">
                <div>
                  <Icon size={29} strokeWidth={1.6} />
                  <span>0{i + 1}</span>
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>
        <Stories open={open} />
        <section className="wrap split faq" id="faq">
          <div className="reveal">
            <div className="eyebrow">FAQs</div>
            <h2>
              Shipping
              <br />
              questions<span>.</span>
            </h2>
          </div>
          <div className="reveal">
            {questions.map(([q, a]) => (
              <details name="faq" key={q}>
                <summary>
                  {q}
                  <Plus size={22} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="wrap callout reveal">
          <h2>Ready to ship?</h2>
          <button className="btn dark" onClick={() => open({ type: 'quote', mode: 'Road' })}>
            Get a quote <ArrowUpRight size={19} />
          </button>
        </section>
      </main>
      <SiteFooter open={open} logo={<Logo />} />
      {view && <Dialog view={view} close={() => open(null)} open={open} />}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
