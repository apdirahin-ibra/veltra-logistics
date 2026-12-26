import { useRef, useEffect } from 'react'
import { ArrowUp, Umbrella, Wine } from 'lucide-react'
import { publicAsset } from './assets'
import './parcel.css'

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n))

// Each flap pivots around the top edge of its parent panel.
export default function Parcel() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const stage = ref.current!,
      process = stage.closest('section')!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const render = () => {
      frame = 0
      const bounds = process.getBoundingClientRect()
      const top = stage.getBoundingClientRect().top
      const p = motion.matches
        ? 1
        : clamp(
            window.innerWidth <= 720
              ? (innerHeight * 0.8 - top) / (innerHeight * 0.55)
              : (innerHeight * 0.49 - bounds.top) / (bounds.height * 0.57),
          )
      stage.style.setProperty('--yaw', -53 + 26 * p + 'deg')
      stage.style.setProperty('--inner', -28 + 118 * smooth(p / 0.45) + 'deg')
      stage.style.setProperty('--outer', -34 + 124 * smooth((p - 0.34) / 0.46) + 'deg')
      stage.style.setProperty('--seal', String(smooth((p - 0.79) / 0.17)))
      stage.style.setProperty('--seal-end', String(smooth((p - 0.96) / 0.04)))
    }
    const request = () => {
      if (!frame) frame = requestAnimationFrame(render)
    }
    render()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    motion.addEventListener('change', request)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
      motion.removeEventListener('change', request)
    }
  }, [])
  return (
    <div className="parcel-stage" ref={ref} aria-hidden="true">
      <div className="parcel">
        <div className="floor" />
        <div className="face back">
          <div className="flap" />
        </div>
        <div className="face left">
          <div className="flap" />
        </div>
        <div className="face right">
          <div className="flap" />
          <div className="address">
            <b>VLT-240817</b>
            <i />
            SIN · MBA
          </div>
          <div className="tape-end" />
        </div>
        <div className="face front">
          <div className="flap" />
          <div className="box-logo">
            <img src={publicAsset('veltra.svg')} alt="" />
            Veltra
          </div>
          <div className="symbols">
            <ArrowUp />
            <ArrowUp />
            <Wine />
            <Umbrella />
          </div>
        </div>
        <div className="tape" />
      </div>
    </div>
  )
}
