import { useEffect, useRef, useState } from 'react'
import { Rotate3d } from 'lucide-react'
import * as T from 'three'
import { makeCargo } from './container'
import { publicAsset } from './assets'

export default function Cargo() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const canvas = ref.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        canvas,
        powerPreference: 'low-power',
      })
    } catch {
      setFailed(true)
      return
    }
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(30, 1, 0.1, 60)
    camera.position.set(0, 0, 14)
    const key = new T.DirectionalLight(0xfff6ec, 2.18)
    key.position.set(-4, 7, 6)
    const rim = new T.DirectionalLight(0xffffff, 1.42)
    rim.position.set(3, 6, -4)
    scene.add(new T.HemisphereLight(0xffffff, 0xffe7df, 1.54), key, rim)
    const model = makeCargo()
    scene.add(model)
    let frame = 0,
      visible = false,
      down = false,
      start = 0,
      angle = 0,
      target = 0,
      base = 0,
      previous = 0,
      elapsed = 0
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas
      if (!w || !h) return
      renderer.setPixelRatio(Math.min(2, devicePixelRatio))
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      const viewHeight = Math.max(5.84, 7.52 / camera.aspect)
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(viewHeight / 28))
      camera.updateProjectionMatrix()
      request()
    }
    function draw(now: number) {
      frame = 0
      const dt = Math.min(0.05, (now - previous) / 1000)
      previous = now
      if (!motion.matches) elapsed += dt
      const scroll = motion.matches
        ? 0
        : Math.max(0, -canvas.getBoundingClientRect().top / canvas.clientHeight)
      const sway = Math.sin(elapsed * 1.14) * 0.018
      angle += (target - angle) * (motion.matches ? 1 : 1 - Math.exp(-dt * 15))
      model.rotation.order = 'ZXY'
      model.rotation.set(
        0.205 + 0.018 * Math.cos(elapsed * 0.82),
        -0.515 + angle + Math.sin(elapsed * 0.87) * 0.046 - scroll * 0.94,
        -0.046 + sway + 0.12 * scroll,
      )
      model.position.set(6.4 * sway, 0.06 + 0.045 * Math.sin(elapsed * 1.6) - 0.48 * scroll, 0)
      renderer.render(scene, camera)
      if (!motion.matches && visible) request()
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) request()
    })
    observer.observe(canvas)
    canvas.onpointerdown = (e) => {
      if (e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      down = true
      start = e.clientX
      base = target
    }
    canvas.onpointermove = (e) => {
      if (!down) return
      target = base + ((e.clientX - start) * 6) / canvas.clientWidth
      request()
    }
    canvas.onlostpointercapture = () => {
      down = false
    }
    canvas.onkeydown = (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return
      e.preventDefault()
      target = e.key === 'Home' ? 0 : target + (e.key === 'ArrowLeft' ? -0.4 : 0.4)
      request()
    }
    canvas.ondblclick = () => {
      target = 0
      request()
    }
    motion.addEventListener('change', request)
    resize()
    setReady(true)
    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      observer.disconnect()
      motion.removeEventListener('change', request)
      model.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose()
          o.material.map?.dispose()
          o.material.dispose()
        }
      })
      renderer.dispose()
    }
  }, [])
  return (
    <>
      <canvas
        ref={ref}
        className={ready ? 'ready' : ''}
        hidden={failed}
        role="img"
        tabIndex={0}
        aria-label="Veltra freight container. Drag or use the left and right arrows to rotate. Press Home to reset."
      />
      {failed ? (
        <img className="fallback" src={publicAsset('ocean.webp')} alt="Containers aboard a cargo ship" />
      ) : (
        <span className="drag">
          <Rotate3d size={20} strokeWidth={1.5} /> Drag to rotate
        </span>
      )}
    </>
  )
}
