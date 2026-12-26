import { useEffect, useRef, useState } from 'react'
import { publicAsset } from './assets'
import { ArrowRight, ArrowUpRight, Check, ChevronDown, CircleDot, ScanLine, X } from 'lucide-react'
import {
  cities,
  estimate,
  getShipment,
  limit,
  modes,
  services,
  shipments,
  type Mode,
  type Hub,
} from './logistics'

export type View = { type: 'track'; id: string } | { type: 'quote' | 'detail'; mode: Mode }
export type Open = (view: View) => void

export function TrackingForm({ open, initial = '' }: { open: Open; initial?: string }) {
  const [value, setValue] = useState(initial)
  return (
    <form
      className="tracker"
      onSubmit={(e) => {
        e.preventDefault()
        open({ type: 'track', id: value.trim() })
      }}
    >
      <ScanLine aria-hidden size={23} strokeWidth={1.7} />
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={40}
        aria-label="Tracking number"
        placeholder="Enter tracking number"
      />
      <button className="btn accent">
        Track <ArrowRight size={18} />
      </button>
    </form>
  )
}

function Track({ id, open }: { id: string; open: Open }) {
  const shipment = getShipment(id)
  return (
    <>
      <div className="eyebrow">Tracking demo</div>
      <h2>Track shipment</h2>
      <TrackingForm initial={id} open={open} />
      <div aria-live="polite">
        {shipment ? (
          <div className="result">
            <small>
              {shipment.id} · {shipment.mode} freight
            </small>
            <h3>
              {shipment.from} <ArrowRight size={21} /> {shipment.to}
            </h3>
            <ol>
              {shipment.events.map((event, i) => (
                <li
                  key={event}
                  className={i < shipment.stage ? 'done' : i === shipment.stage ? 'active' : ''}
                >
                  {i < shipment.stage ? <Check size={16} /> : <CircleDot size={16} />}
                  {event}
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <p className="note">
            {id
              ? 'No matching shipment. Try one of the sample IDs below.'
              : 'Select a sample ID to explore the stages of a shipment.'}
          </p>
        )}
      </div>
      <div className="sample-list">
        {shipments.map((s) => (
          <button key={s.id} onClick={() => open({ type: 'track', id: s.id })}>
            {s.id}
          </button>
        ))}
      </div>
    </>
  )
}
function Quote({ initial }: { initial: Mode }) {
  const [mode, setMode] = useState(initial)
  const [from, setFrom] = useState<Hub>('Rotterdam')
  const [to, setTo] = useState<Hub>(initial === 'Road' ? 'Hamburg' : 'Dubai')
  const [weight, setWeight] = useState('250')
  const [show, setShow] = useState(false)
  const options = mode === 'Road' ? cities.slice(0, 4) : cities
  const result = estimate(mode, from, to, Number(weight))
  return (
    <>
      <div className="eyebrow">Freight calculator</div>
      <h2>Get a quote</h2>
      <form
        className="calculator"
        onSubmit={(e) => {
          e.preventDefault()
          setShow(true)
        }}
        onChange={() => setShow(false)}
      >
        <div className="toggle">
          {modes.map((m) => (
            <button
              type="button"
              key={m}
              aria-pressed={m === mode}
              onClick={() => {
                setMode(m)
                setShow(false)
                if (
                  m === 'Road' &&
                  (!cities.slice(0, 4).includes(from) || !cities.slice(0, 4).includes(to))
                ) {
                  setFrom('Rotterdam')
                  setTo('Hamburg')
                }
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="city-fields">
          {['From', 'To'].map((label, i) => (
            <label key={label}>
              {label}
              <span className="select">
                <select
                  value={i ? to : from}
                  onChange={(e) => {
                    const city = e.target.value as Hub
                    if (i) setTo(city)
                    else {
                      setFrom(city)
                      if (to === city) setTo(from)
                    }
                  }}
                >
                  {options.map((city) => (
                    <option disabled={!!i && city === from} key={city}>
                      {city}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </span>
            </label>
          ))}
        </div>
        <label>
          Shipment weight (kg)
          <input
            required
            type="number"
            min={1}
            max={limit[mode]}
            step="any"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </label>
        <button className="btn dark">
          Calculate estimate <ArrowRight size={18} />
        </button>
      </form>
      <div aria-live="polite">
        {show && result && (
          <div className="price">
            <div>
              <small>Estimated cost</small>
              <strong>${result.price.toLocaleString('en-US')} USD</strong>
            </div>
            <div>
              <small>Transit time</small>
              <strong>{result.transit}</strong>
            </div>
          </div>
        )}
      </div>
      <p className="note">
        Demo rates for general freight between selected hubs. Estimates exclude duties, insurance,
        and local delivery.
      </p>
    </>
  )
}
export function Dialog({ view, close, open }: { view: View; close: () => void; open: Open }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = ''
    }
  }, [])
  useEffect(() => {
    dialog.current?.scrollTo(0, 0)
  }, [view.type])
  return (
    <dialog
      aria-label={
        view.type === 'track'
          ? 'Track shipment'
          : view.type === 'quote'
            ? 'Get a quote'
            : 'Service details'
      }
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modal">
        <button className="close" aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
        {view.type === 'track' ? (
          <Track id={view.id} open={open} key={view.id} />
        ) : view.type === 'quote' ? (
          <Quote initial={view.mode} />
        ) : (
          <>
            <img className="cover" src={publicAsset(view.mode.toLowerCase() + '.webp')} alt="" />
            <div className="eyebrow">Our services</div>
            <h2>{services[view.mode].title}</h2>
            <p>{services[view.mode].text}</p>
            <ul>
              {services[view.mode].features.map((f) => (
                <li key={f}>
                  <Check size={16} />
                  {f}
                </li>
              ))}
            </ul>
            <button className="btn dark" onClick={() => open({ type: 'quote', mode: view.mode })}>
              Get a quote <ArrowUpRight size={18} />
            </button>
          </>
        )}
      </div>
    </dialog>
  )
}
