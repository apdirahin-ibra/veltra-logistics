import { useEffect, useRef, useState } from 'react'
import land from './land.json'
import { hubs, lanes, type Hub } from './logistics'
import { ArrowRight, Plane, Ship, Truck } from 'lucide-react'
import Satellite from './Satellite'
import { ease } from './motion'
import { aircraft } from './aircraft'

const rad = Math.PI / 180
function sphere([lon, lat]: number[]) {
  return [
    Math.sin(lon * rad) * Math.cos(lat * rad),
    Math.sin(lat * rad),
    Math.cos(lon * rad) * Math.cos(lat * rad),
  ]
}
const points = land.map(sphere)
const icons = { Air: Plane, Ocean: Ship, Road: Truck }

// Spherical interpolation keeps the plane moving at a steady speed over the longer lane.
function arc(from: Hub, to: Hub, altitude: number) {
  const a = sphere(hubs[from])
  const b = sphere(hubs[to])
  const angle = Math.acos(
    Math.max(
      -1,
      Math.min(
        1,
        a.reduce((dot, v, i) => dot + v * b[i], 0),
      ),
    ),
  )
  const chord = Math.sin(angle)
  return (t: number) => {
    const start = Math.sin((1 - t) * angle) / chord
    const end = Math.sin(t * angle) / chord
    return a.map((v, i) => (v * start + b[i] * end) * (1 + altitude * Math.sin(t * Math.PI)))
  }
}

export default function Network() {
  const [active, setActive] = useState(0)
  const origin = lanes[active].from === 'Shanghai' ? 'Shanghai' : 'Dubai'
  const canvas = useRef<HTMLCanvasElement>(null)
  const rotation = useRef([-8, 16])
  const plane = useRef<HTMLCanvasElement>(null)
  const model = useRef<ReturnType<typeof aircraft> | null>(null)
  useEffect(
    () => () => {
      model.current?.dispose()
      model.current = null
    },
    [],
  )
  const chapter = useRef<HTMLElement>(null)
  const journey = useRef(0)
  useEffect(() => {
    const el = canvas.current!,
      c = el.getContext('2d')!
    const mode = matchMedia('(prefers-reduced-motion: reduce)')
    const { from, to } = lanes[active]
    const lon = (hubs[from][0] + hubs[to][0]) / 2
    const lat = (hubs[from][1] + hubs[to][1]) / 2
    const selectedArc = arc(from, to, 0.19)
    const flightArc = arc(origin, 'Mogadishu', 0.13)
    const path = Array.from({ length: 101 }, (_, i) => selectedArc(i / 100))
    const flight = path.map((_, i) => flightArc(i / 100))
    let failed = false
    let frame = 0,
      visible = false,
      prev = 0
    const draw = (time: number) => {
      if (!visible) return
      if (!mode.matches) frame = requestAnimationFrame(draw)
      const p = journey.current
      const liner = plane.current!
      const flying = p > 0.035 && p < 0.278 && !mode.matches
      if (!flying) liner.style.opacity = '0'
      if (p >= 0.415 && !mode.matches) return
      const dt = Math.min(64, time - prev)
      prev = time
      const rect = el.parentElement!.getBoundingClientRect()
      const scroll = mode.matches
        ? 0
        : Math.min(1, Math.max(-1, (rect.top + rect.height / 2 - innerHeight / 2) / innerHeight))
      const mix = mode.matches ? 1 : 1 - Math.exp(-dt / 180)
      const angles = rotation.current
      angles[0] += (lon - scroll * 67 - angles[0]) * mix
      angles[1] += (lat - 8 - angles[1]) * mix
      const t = ease(0.062, 0.248, p)
      const pan = ease(0, 0.074, p)
      const landing = ease(0.218, 0.326, p)
      // Lead the jet across Asia, then settle over the satellite zoom's center.
      const [px, py, pz] = flightArc(origin === 'Shanghai' ? 0.22 + 0.68 * t : 0.5)
      const targetLon = Math.atan2(px, pz) / rad
      const targetLat = Math.atan2(py, Math.hypot(px, pz)) / rad
      const [arrivalLon, arrivalLat] = hubs.Mogadishu
      const focusLon =
        ((1 - pan) * angles[0] + pan * ((1 - landing) * targetLon + landing * arrivalLon)) * rad
      const focusLat =
        ((1 - pan) * angles[1] + pan * ((1 - landing) * targetLat + landing * arrivalLat)) * rad
      const sx = Math.sin(focusLon),
        cx = Math.cos(focusLon),
        sy = Math.sin(focusLat),
        cy = Math.cos(focusLat)
      function project([x, y, z]: number[]) {
        const d = x * sx + z * cx
        return [340 + 288 * (x * cx - z * sx), 340 - 288 * (y * cy - d * sy), d * cy + y * sy]
      }
      c.setTransform(2, 0, 0, 2, 0, 0)
      c.globalAlpha = 1
      c.clearRect(0, 0, 680, 680)
      const bg = c.createRadialGradient(205, 140, 8, 325, 335, 314)
      bg.addColorStop(0, '#474b51')
      bg.addColorStop(0.78, '#25272b')
      bg.addColorStop(1, '#121316')
      c.fillStyle = bg
      c.beginPath()
      c.arc(340, 340, 288, 0, Math.PI * 2)
      c.fill()
      c.lineWidth = 1
      c.strokeStyle = '#ffffff32'
      c.stroke()
      c.fillStyle = '#a8acb3'
      c.beginPath()
      for (const point of points) {
        const [x, y, z] = project(point)
        if (z < 0) continue
        const radius = 0.8 + 1.42 * z
        c.moveTo(x + radius, y)
        c.arc(x, y, radius, 0, Math.PI * 2)
      }
      c.fill()
      for (const hub of Object.values(hubs)) {
        const [x, y, z] = project(sphere(hub))
        if (z < 0) continue
        c.fillStyle = '#ff5435'
        c.beginPath()
        c.arc(x, y, 4, 0, Math.PI * 2)
        c.fill()
      }
      const featured = p > 0.029
      const route = featured ? flight : path
      const fade = 1 - ease(0.251, 0.325, p)
      c.globalAlpha =
        fade * (to === 'Mogadishu' ? 1 : featured ? ease(0.029, 0.065, p) : 1 - ease(0, 0.029, p))
      c.beginPath()
      for (const vertex of route) {
        const [x, y] = project(vertex)
        c.lineTo(x, y)
      }
      c.strokeStyle = '#ff6043'
      c.lineWidth = 2.6
      c.stroke()
      const phase = featured ? t : mode.matches ? 0.5 : (time / 3800) % 1
      const [tx, ty] = project((featured ? flightArc : selectedArc)(phase))
      const globeBounds = el.getBoundingClientRect()
      const stageBounds = liner.parentElement!.getBoundingClientRect()
      if (flying && !failed) {
        if (!model.current) {
          try {
            model.current = aircraft(liner)
          } catch {
            failed = true
          }
        }
        const [ux, uy] = project(flightArc(Math.max(0, t - 0.006))),
          [vx, vy] = project(flightArc(Math.min(1, t + 0.006)))
        const heading = Math.atan2(vy - uy, ux - vx)
        liner.style.opacity = String(ease(0.047, 0.078, p) * (1 - ease(0.241, 0.278, p)))
        model.current?.draw(
          globeBounds.left - stageBounds.left + (tx * globeBounds.width) / 680,
          globeBounds.top - stageBounds.top + (ty * globeBounds.height) / 680,
          heading,
          t,
        )
      }
      c.fillStyle = 'white'
      c.beginPath()
      c.arc(tx, ty, 4, 0, Math.PI * 2)
      c.fill()
      const globeScale = globeBounds.width / 680
      const visibleLeft = Math.max(5, (stageBounds.left - globeBounds.left + 14) / globeScale)
      const visibleRight = Math.min(675, (stageBounds.right - globeBounds.left - 14) / globeScale)
      for (const [i, city] of (featured ? [origin, 'Mogadishu'] : [from, to]).entries()) {
        const [x, y, facing] = project(route[i ? 100 : 0])
        if (facing <= 0) continue
        c.fillStyle = '#fa4427'
        c.beginPath()
        c.arc(x, y, 8, 0, Math.PI * 2)
        c.fill()
        c.strokeStyle = 'white'
        c.lineWidth = 2
        c.stroke()
        c.font = '600 16px "Inter Variable", sans-serif'
        c.textAlign = 'center'
        const width = c.measureText(city).width + 26
        const spread = Math.min(106, ((stageBounds.width / rect.width) * 340) / 1.96 - 86)
        const left = Math.max(
            visibleLeft,
            Math.min(x - width / 2 + (i ? -1 : 1) * spread * pan, visibleRight - width),
          ),
          top = (i ? y + 19 : y - 52) + (i ? -14 : 14) * pan
        c.fillStyle = 'white'
        c.beginPath()
        c.roundRect(left, top, width, 33, 16)
        c.fill()
        c.fillStyle = '#17181a'
        c.fillText(city, left + width / 2, top + 22)
      }
    }
    const start = () => {
      cancelAnimationFrame(frame)
      if (visible) frame = requestAnimationFrame(draw)
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      start()
    })
    io.observe(el)
    mode.addEventListener('change', start)
    return () => {
      io.disconnect()
      cancelAnimationFrame(frame)
      mode.removeEventListener('change', start)
    }
  }, [active, origin])
  return (
    <section
      className="network"
      id="network"
      ref={chapter}
      aria-label="Global network and satellite journey"
    >
      <div className="pin">
        <div className="wrap net-grid">
          <div className="routes">
            <div className="eyebrow">Our network</div>
            <h2>
              Explore our
              <br /> freight routes<span>.</span>
            </h2>
            <p className="route-hint">
              Choose Dubai or Shanghai, then scroll to follow the delivery to Hodan.
            </p>
            {lanes.map(({ from, to, mode }, i) => {
              const Icon = icons[mode]
              return (
                <button key={from + to} onClick={() => setActive(i)} aria-pressed={i === active}>
                  <Icon size={21} />
                  {from === 'Shanghai' ? 'Shanghai, China' : from}
                  <ArrowRight size={17} />
                  {to}
                  <small>{mode}</small>
                </button>
              )
            })}
          </div>
          <div className="orb">
            <canvas
              width="1360"
              height="1360"
              ref={canvas}
              aria-label={'Route from ' + lanes[active].from + ' to ' + lanes[active].to}
              role="img"
            />
          </div>
        </div>
        <canvas
          ref={plane}
          className="flight-plane"
          aria-label={`Veltra cargo plane flying from ${origin} to Mogadishu`}
          role="img"
        />
        <Satellite chapter={chapter} globe={canvas} journey={journey} origin={origin} />
      </div>
    </section>
  )
}
