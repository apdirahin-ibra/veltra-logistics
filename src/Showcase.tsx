import { useState, type ReactNode, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, PackageSearch } from 'lucide-react'
import type { Open } from './Dialogs'
import { modes, services } from './logistics'
import { publicAsset } from './assets'

const fleet = [
  {
    name: 'Cargo aircraft',
    description: 'Time-sensitive freight · Up to 3 t',
    image: 'jet',
    mode: 'Air',
  },
  { name: 'Delivery van', description: 'Last mile · Hodan', image: 'hodan', mode: 'Track' },
  {
    name: 'Long-haul truck',
    description: 'Dedicated loads · Up to 24 t',
    image: 'truck',
    mode: 'Road',
  },
  {
    name: 'Container ship',
    description: 'Shared or full · 20 ft and 40 ft',
    image: 'vessel',
    mode: 'Ocean',
  },
] as const

function tilt(e: PointerEvent<HTMLButtonElement>) {
  if (e.pointerType !== 'mouse') return
  const el = e.currentTarget,
    rect = el.getBoundingClientRect()
  el.style.setProperty('--rx', (0.5 - (e.clientY - rect.top) / rect.height) * 10 + 'deg')
  el.style.setProperty('--ry', ((e.clientX - rect.left) / rect.width - 0.5) * 13 + 'deg')
}
export function Bento({ open }: { open: Open }) {
  return (
    <section className="wrap vehicles" id="vehicles">
      <div className="eyebrow">Fleet guide</div>
      <h2>
        Meet the fleet<span>.</span>
      </h2>
      <div className="vehicle-grid">
        {fleet.map(({ name, description, image, mode }) => (
          <button
            key={image}
            className={'vehicle reveal ' + image}
            onPointerMove={tilt}
            onPointerLeave={(e) => {
              e.currentTarget.style.removeProperty('--rx')
              e.currentTarget.style.removeProperty('--ry')
            }}
            onClick={() =>
              open(
                mode === 'Track' ? { type: 'track', id: 'VLT-240819' } : { type: 'detail', mode },
              )
            }
          >
            <strong>{name}</strong>
            <small>{description}</small>
            <span className="arrow">
              <ArrowUpRight size={19} />
            </span>
            <img loading="lazy" src={publicAsset(image + '.webp')} alt="" />
          </button>
        ))}
      </div>
    </section>
  )
}

const stories = [
  [
    'Hodan Home',
    'Mogadishu',
    'A supplier in Dubai sent our fabric samples by air. I saw the customs update before opening the shop, and the van arrived in Hodan that afternoon.',
    'hodan',
    'VLT-240819',
  ],
  [
    'Kisiwa Goods',
    'Mombasa',
    'We shared a container from Singapore for our first order. That left enough in the budget to bring in a second range of kitchenware.',
    'port',
    'VLT-240817',
  ],
  [
    'Forma Studio',
    'Barcelona',
    'Our installers needed the fixtures before the showroom opened. We used the truck updates from Hamburg to schedule the crew for the right morning.',
    'road',
    'VLT-240818',
  ],
]
export function Stories({ open }: { open: Open }) {
  const [index, set] = useState(0)
  const [name, city, quote, image, id] = stories[index]
  const turn = (n: number) => set((i) => (i + n + stories.length) % stories.length)
  return (
    <section className="stories" id="stories">
      <div className="wrap">
        <div className="eyebrow">Sample stories · Fictional customers</div>
        <h2>
          Customer stories<span>.</span>
        </h2>
        <div className="story-grid reveal">
          <div className="story-image">
            <img key={image} alt="" loading="lazy" src={publicAsset(image + '.webp')} />
          </div>
          <div className="story-copy">
            <div aria-live="polite" key={name}>
              <blockquote>“{quote}”</blockquote>
              <strong>{name}</strong> · {city}
            </div>
            <button className="story-track" onClick={() => open({ type: 'track', id })}>
              <PackageSearch size={18} /> Track sample shipment <ArrowUpRight size={16} />
            </button>
            <div className="story-controls">
              <button aria-label="Previous story" onClick={() => turn(-1)}>
                <ArrowLeft />
              </button>
              <span>0{index + 1} / 03</span>
              <button aria-label="Next story" onClick={() => turn(1)}>
                <ArrowRight />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function SiteFooter({ open, logo }: { open: Open; logo: ReactNode }) {
  return (
    <footer className="site-footer" id="footer">
      <div className="wrap">
        <div className="footer-content">
          <button className="footer-track" onClick={() => open({ type: 'track', id: '' })}>
            <PackageSearch size={25} aria-hidden="true" />
            <ArrowUpRight className="footer-track-arrow" size={21} aria-hidden="true" />
            <strong>Track your shipment</strong>
            <span>See where your freight is.</span>
          </button>
          <nav className="footer-links" aria-label="Footer">
            <div>
              <h2>Freight</h2>
              {modes.map((mode) => (
                <button key={mode} onClick={() => open({ type: 'detail', mode })}>
                  {services[mode].title}
                </button>
              ))}
              <a href="#vehicles">Fleet guide</a>
            </div>
            <div>
              <h2>Veltra</h2>
              <a href="#about">About us</a>
              <a href="#network">Our network</a>
              <a href="#industries">Industries</a>
              <a href="#stories">Customer stories</a>
            </div>
            <div>
              <h2>Shipping</h2>
              <button onClick={() => open({ type: 'quote', mode: 'Air' })}>Get a quote</button>
              <a href="#process">How it works</a>
              <a href="#faq">FAQs</a>
            </div>
          </nav>
        </div>
        <div className="footer-art">
          <div className="footer-wordmark">
            {logo}
            <p>Local delivery in Mogadishu, Somalia.</p>
          </div>
          <div className="footer-container" aria-hidden="true">
            <div className="crate">
              <i>Veltra</i>
              <i />
              <i />
            </div>
          </div>
        </div>
        <div className="footer-base">
          <small>© 2026 Veltra Logistics · Demo website</small>
          <a className="footer-top" href="#home">
            Back to top{' '}
            <span>
              <ArrowUp size={17} aria-hidden="true" />
            </span>
          </a>
        </div>
      </div>
    </footer>
  )
}
