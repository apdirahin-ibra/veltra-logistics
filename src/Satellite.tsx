import { useEffect, useRef, type RefObject } from 'react'
import { ArrowDown, CircleCheck, LocateFixed } from 'lucide-react'
import { clamp, ease, useChapter } from './motion'

import { delivery } from './delivery'
import { publicAsset } from './assets'

const places = [
  [4, 'Africa'],
  [6, 'Somalia'],

  [10.4, 'Banaadir'],
  [12.5, 'Mogadishu'],
  [15, 'Hodan'],
] as const
const anchorLevels = new Set([4, 8, 12, 16, 18])

type Props = {
  chapter: RefObject<HTMLElement | null>
  globe: RefObject<HTMLCanvasElement | null>
  journey: RefObject<number>
  origin: 'Dubai' | 'Shanghai'
}
export default function Satellite({ chapter, globe, journey, origin }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLCanvasElement>(null)
  const refresh = useRef<((level: number) => boolean) | null>(null)
  const viewLevel = useRef(4)
  const caption = useRef<HTMLHeadingElement>(null)
  const distance = useRef<HTMLSpanElement>(null)
  const skip = useRef<HTMLAnchorElement>(null)
  const last = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = map.current!,
      ctx = el.getContext('2d', { alpha: false })!
    const frames = new Map<number, HTMLImageElement>()
    const requested = new Set<number>()
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const loadedAt = new Map<number, number>()
    let blendFrame = 0
    let disposed = false,
      near = false
    function load(z: number) {
      if (requested.has(z) || z > 18 || z < 4) return
      requested.add(z)
      const image = new Image()
      image.decoding = 'async'
      const radius = 20037508.34
      const x = (45.3061 * radius) / 180,
        y = (Math.asinh(Math.tan((2.039 * Math.PI) / 180)) * radius) / Math.PI
      const d = (radius * 4) / 2 ** z
      const bounds = [x - d, y - d, x + d, y + d].map((v) => v.toFixed(2)).join(',')
      image.src =
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=' +
        bounds +
        '&bboxSR=3857&imageSR=3857&size=1024,1024&format=jpg&f=image'
      image
        .decode()
        .then(() => {
          if (disposed) return
          frames.set(z, image)
          loadedAt.set(z, performance.now())
          if (near && Math.abs(viewLevel.current - z) < 3) render(viewLevel.current)
        })
        .catch(() => {
          if (!disposed && !frames.size) el.classList.add('missing')
        })
    }
    const render = (level: number) => {
      if (!near || motion.matches) return false
      const z = Math.min(18, Math.floor(level))
      // Keep a few sharp reference levels for rapid scrolls and rewinds.
      for (const n of frames.keys())
        if (!anchorLevels.has(n) && Math.abs(n - z) > 5) {
          frames.delete(n)
          loadedAt.delete(n)
          requested.delete(n)
        }
      for (const n of [z, z - 1, z + 1, z + 2, z - 2, z + 3, z + 4, z + 5]) load(n)
      const { width: w, height: h } = el
      // At every octave the same point stays under the reticle. Crop before
      // drawing to avoid allocating enlarged intermediate images.
      const layer = (n: number, alpha: number) => {
        const image = frames.get(n)!
        const k = image.naturalWidth / (Math.max(w, h) * 2 ** (level - n))
        const sw = w * k,
          sh = h * k
        ctx.globalAlpha = alpha
        ctx.drawImage(
          image,
          (image.naturalWidth - sw) / 2,
          (image.naturalHeight - sh) / 2,
          sw,
          sh,
          0,
          0,
          w,
          h,
        )
      }
      let lower = z - 1
      while (lower >= 4 && !frames.has(lower)) lower--
      // Blend newly decoded levels in time as well as in projected distance.
      const now = performance.now()
      let pending = false
      const opacity = (n: number) => {
        const age = now - (loadedAt.get(n) ?? 0)
        if (age < 170) pending = true
        return ease(0, 170, age)
      }
      if (lower >= 4) {
        const alpha = opacity(lower)
        let base = lower - 1
        while (base >= 4 && !frames.has(base)) base--
        if (alpha < 1 && base >= 4) layer(base, 1)
        layer(lower, base >= 4 ? alpha : 1)
      }
      if (frames.has(z)) layer(z, lower >= 4 ? ease(0, 0.65, level - z) * opacity(z) : 1)
      if (pending && !blendFrame)
        blendFrame = requestAnimationFrame(() => {
          blendFrame = 0
          render(viewLevel.current)
        })
      ctx.globalAlpha = 1
      const ready = lower >= 4 || frames.has(z)
      if (ready) {
        el.classList.remove('missing')
        el.style.visibility = 'visible'
      }
      return ready
    }
    refresh.current = render
    const resize = new ResizeObserver(() => {
      const w = el.clientWidth,
        h = el.clientHeight
      if (!w || !h) return
      const ratio = Math.min(devicePixelRatio, 1720 / Math.max(w, h))
      el.width = Math.round(w * ratio)
      el.height = Math.round(h * ratio)
      render(viewLevel.current)
    })
    resize.observe(el)
    const io = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting
        if (near && !motion.matches) {
          anchorLevels.forEach(load)
          render(viewLevel.current)
        }
      },
      { rootMargin: '180% 0px' },
    )
    io.observe(el)
    return () => {
      disposed = true
      cancelAnimationFrame(blendFrame)
      frames.clear()
      resize.disconnect()
      io.disconnect()
      refresh.current = null
    }
  }, [])

  const drive = useRef<HTMLCanvasElement>(null)
  const driver = useRef<ReturnType<typeof delivery> | null>(null)
  const failed = useRef(false)
  useEffect(() => {
    const canvas = drive.current!
    const fallback = () => {
      failed.current = true
      stage.current?.classList.remove('has-drive')
    }
    canvas.addEventListener('webglcontextlost', fallback)
    return () => {
      canvas.removeEventListener('webglcontextlost', fallback)
      driver.current?.dispose()
      driver.current = null
    }
  }, [])

  useChapter(chapter, (progress, reduced) => {
    const p = clamp(progress / 0.705)
    const t = clamp((progress - 0.59) / 0.33)
    if (!reduced && progress > 0.35 && !failed.current) {
      try {
        if (!driver.current || progress >= 0.59) {
          driver.current ??= delivery(drive.current!)
          driver.current.draw(t)
          stage.current!.classList.add('has-drive')
        }
      } catch (error) {
        failed.current = true
        stage.current!.classList.remove('has-drive')
        console.warn('Using static delivery illustration', error)
      }
    }
    const canvas = globe.current!,
      overlay = stage.current!,
      pin = overlay.parentElement!
    const routes = pin.querySelector<HTMLElement>('.routes')!
    const box = canvas.parentElement!.getBoundingClientRect(),
      viewport = overlay.getBoundingClientRect()
    journey.current = p
    const center = ease(0, 0.075, p),
      mapOpacity = ease(0.303, 0.407, p)
    const x = (viewport.left + viewport.width / 2 - box.left - box.width / 2) * center
    const y = (viewport.top + viewport.height / 2 - box.top - box.height / 2) * center
    const globeTarget = (Math.max(viewport.width, viewport.height) * 1.92) / box.width
    const approach = Math.min(1.96, Math.max(1.72, (viewport.height / box.width) * 1.55))
    const zoom = Math.exp(
      Math.log(approach) * ease(0, 0.1, p) +
        Math.log(globeTarget / approach) * ease(0.238, 0.41, p),
    )
    canvas.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + zoom + ')'
    canvas.style.opacity = String(1 - ease(0.39, 0.414, p))
    routes.style.opacity = String(1 - ease(0, 0.045, p))
    routes.inert = p > 0.045
    const travel = clamp((p - 0.352) / 0.554)
    // Ease both ends of the logarithmic zoom, keeping a steady cruising speed.
    const ramp = (v: number) => (v < 0.1 ? (v * v) / 0.18 : (v - 0.05) / 0.9)
    const level = 4 + 15.35 * (travel < 0.5 ? ramp(travel) : 1 - ramp(1 - travel))
    if (!reduced && level !== viewLevel.current) refresh.current?.(level)
    viewLevel.current = level
    overlay.style.setProperty('--map', String(mapOpacity))
    overlay.style.setProperty('--info', String(ease(0.047, 0.083, p)))
    overlay.style.setProperty('--geography', String(ease(0.278, 0.355, p)))
    overlay.style.setProperty('--street', String(ease(0.846, 0.933, p)))
    overlay.style.setProperty('--arrival', String(ease(0.883, 0.927, progress)))
    overlay.style.setProperty('--zoom-progress', String(progress))
    overlay.style.setProperty('--van-scale', String(1.1 - 0.1 * ease(0.856, 1, p)))
    skip.current!.inert = reduced || p < 0.082
    const driving =
      driver.current && !failed.current ? ease(0.12, 0.2, t) * (1 - ease(0.73, 0.81, t)) : 0
    overlay.style.setProperty('--driving', String(driving))
    last.current!.inert = progress < 0.91 && !reduced
    const place = places.reduce<string>((label, [z, place]) => (level >= z ? place : label), '')
    if (caption.current!.textContent !== place) caption.current!.textContent = place
    const span =
      (((40075016.68 * 4 * Math.cos((2.039 * Math.PI) / 180)) / 2 ** level) * viewport.width) /
      Math.max(1, viewport.width, viewport.height)
    const scale =
      span > 1500
        ? Math.round(span / 1000).toLocaleString('en-US') + ' km'
        : Math.round(span) + ' m'
    if (distance.current!.textContent !== scale) distance.current!.textContent = scale
  })

  return (
    <div ref={stage} className="satellite">
      <div className="map-backdrop">Hodan · Mogadishu</div>
      <canvas
        ref={map}
        className="map-layer"
        role="img"
        aria-label="Satellite and aerial zoom into Hodan, Mogadishu, Somalia"
      />
      <img
        className="street"
        src={publicAsset('hodan.webp')}
        loading="lazy"
        alt="Illustration of a Veltra van on a street in Hodan, Mogadishu"
      />
      <canvas
        className="street van-world"
        ref={drive}
        role="img"
        aria-label="A Veltra van drives through Hodan and stops at the customer's door"
      />
      <div className="shade" />
      <div className="flight-ui wrap">
        <div className="air-caption">
          <div className="eyebrow">Veltra Cargo</div>
          <strong>{origin === 'Shanghai' ? 'Shanghai, China' : origin} → Mogadishu</strong>
        </div>
        <div className="flight-title">
          <div className="eyebrow">The last mile</div>
          <h2 ref={caption}>Africa</h2>
        </div>
        <a ref={skip} className="skip" href="#fleet">
          Skip journey <ArrowDown size={15} />
        </a>
        <div className="reticle" aria-hidden="true">
          <i />
        </div>
        <div className="coordinates">
          <LocateFixed size={17} />
          2.0390° N &nbsp; 45.3061° E
        </div>
        <div className="map-scale">
          ≈ <span ref={distance} /> across view
        </div>
        <div className="credit">
          Esri World Imagery · Maxar, Earthstar Geographics, GIS User Community
        </div>
        <div className="driving eyebrow" aria-hidden="true">
          Out for delivery · Hodan
        </div>
        <div ref={last} className="arrival">
          <div className="eyebrow">
            <CircleCheck size={18} />
            Delivered
          </div>
          <h2>
            Hodan<span>.</span>
          </h2>
          <p>Mogadishu, Banaadir, Somalia &nbsp;·&nbsp; Illustrative delivery</p>
        </div>
      </div>
      <div className="flight-progress" />
    </div>
  )
}
