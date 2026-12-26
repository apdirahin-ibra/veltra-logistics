import { useRef, useState } from 'react'
import { ArrowUpRight, Plus, Truck, Ship, Plane, MapPinned, PackageCheck } from 'lucide-react'
import { cities, lanes, modes, type Mode } from './logistics'
import type { Open } from './Dialogs'
import { clamp, ease, useChapter } from './motion'
import { publicAsset } from './assets'

export function Overview() {
  return (
    <section id="about" className="overview wrap" aria-label="Veltra at a glance">
      <div className="overview-head reveal">
        <div>
          <div className="eyebrow">About Veltra</div>
          <h2>
            One shipment.
            <br />
            One point of contact<span>.</span>
          </h2>
        </div>
        <p>
          From a pallet leaving a factory to a container arriving at port, Veltra brings each leg of
          the journey together under one tracking number.
        </p>
      </div>
      <div className="seascape reveal">
        <img src={publicAsset('port.webp')} alt="Container ship crossing open water" loading="lazy" />
        <div>
          <MapPinned size={18} />
          Singapore to Mombasa
        </div>
      </div>
      <div className="numbers reveal">
        {[
          [cities.length, 'Freight hubs'],
          [modes.length, 'Transport modes'],
          [lanes.length, 'Featured routes'],
        ].map(([n, label]) => (
          <div key={label}>
            <strong>{n}</strong>
            {label}
          </div>
        ))}
      </div>
    </section>
  )
}

const options = [
  {
    icon: Truck,
    title: 'Full truckload',
    info: 'A dedicated truck for large consignments.',
    metric: 'Up to 24 t',
  },
  {
    icon: PackageCheck,
    title: 'Shared truckload',
    info: 'Share trailer space for smaller pallet shipments.',
    metric: 'By the pallet',
  },
  {
    icon: Ship,
    title: 'Ocean container',
    info: 'Choose a dedicated container or share space.',
    metric: '20 ft or 40 ft',
  },
  {
    icon: Plane,
    title: 'Air cargo',
    info: 'Fly urgent stock and parts between major hubs.',
    metric: 'Up to 3 t',
  },
  {
    icon: MapPinned,
    title: 'Local delivery',
    info: 'Complete the trip from the depot to your door.',
    metric: 'Final mile',
  },
]
export function Fleet({ open }: { open: Open }) {
  const root = useRef<HTMLElement>(null)
  const row = useRef<HTMLDivElement>(null)
  useChapter(root, (p) => {
    const el = root.current!,
      track = row.current!
    const travel = Math.max(0, track.scrollWidth - track.clientWidth)
    el.style.setProperty('--road-x', ease(0.02, 0.98, p) * 80 + 10 + '%')
    el.style.setProperty('--rail-x', -travel * clamp((p - 0.08) / 0.84) + 'px')
    el.style.setProperty('--type-x', (0.5 - p) * 9 + 'vw')
  })
  return (
    <section className="fleet" id="fleet" ref={root} aria-label="Fleet and shipping options">
      <div className="pin">
        <div className="wrap fleet-header">
          <div className="eyebrow">Our fleet</div>
          <button className="btn dark" onClick={() => open({ type: 'quote', mode: 'Road' })}>
            Compare rates <ArrowUpRight size={17} />
          </button>
        </div>
        <div className="highway">
          <h2>
            Built to move<span>.</span>
          </h2>
          <div className="road">
            <img src={publicAsset('truck.webp')} loading="lazy" alt="Veltra long-haul truck" />
          </div>
        </div>
        <div className="wrap">
          <div className="freight-row" ref={row}>
            {options.map(({ title, info, icon: Icon, metric }) => (
              <article key={title}>
                <div>
                  <Icon size={25} />
                  <small>{metric}</small>
                </div>
                <h3>{title}</h3>
                <p>{info}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

const sectors: { name: string; text: string; mode: Mode; picture: string; alt: string }[] = [
  {
    name: 'E-commerce',
    text: 'Plan stock replenishment in bulk, then dispatch smaller orders from a local hub.',
    mode: 'Road',
    picture: 'warehouse',
    alt: 'Worker scanning cartons in a fulfillment center',
  },
  {
    name: 'Manufacturing',
    text: 'Keep production moving with air freight for urgent components and ocean freight for regular supply runs.',
    mode: 'Air',
    picture: 'air',
    alt: 'Cargo aircraft above the clouds',
  },
  {
    name: 'Retail',
    text: 'Coordinate deliveries around store opening hours and seasonal product launches.',
    mode: 'Road',
    picture: 'hodan',
    alt: 'A Veltra delivery van in Hodan',
  },
  {
    name: 'Wholesale',
    text: 'Combine purchases from multiple suppliers or reserve a full container for high-volume orders.',
    mode: 'Ocean',
    picture: 'ocean',
    alt: 'Freighter with rows of loaded containers',
  },
]

export function Industries({ open }: { open: Open }) {
  const [index, select] = useState(0)
  return (
    <section id="industries" className="industries split wrap">
      <div className="industry-photo reveal">
        {sectors.map(({ picture, alt }, i) => (
          <img
            key={picture}
            loading="lazy"
            src={publicAsset(picture + '.webp')}
            alt={alt}
            aria-hidden={index !== i}
            className={i === index ? 'current' : ''}
          />
        ))}
      </div>
      <div className="reveal">
        <div className="eyebrow">Industries</div>
        <h2>
          What do you ship<span>?</span>
        </h2>
        {sectors.map(({ name, text, mode }, i) => (
          <div key={name} className="sector">
            <button
              aria-expanded={i === index}
              aria-disabled={i === index}
              aria-controls={'sector-' + i}
              onClick={() => select(i)}
            >
              {name}
              <Plus size={21} />
            </button>
            <div id={'sector-' + i} className="sector-content" inert={i !== index}>
              <div>
                <p>{text}</p>
                <button onClick={() => open({ type: 'detail', mode })}>
                  Explore {mode.toLowerCase()} freight <ArrowUpRight size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
