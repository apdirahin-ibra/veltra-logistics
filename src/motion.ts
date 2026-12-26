import { useEffect, useRef, type RefObject } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export function ease(start: number, end: number, n: number) {
  const t = clamp((n - start) / (end - start))
  return t * t * (3 - 2 * t)
}

export function useSmoothScroll(modal: boolean) {
  const engine = useRef<Lenis | null>(null)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const setup = () => {
      engine.current?.destroy()
      engine.current = motion.matches
        ? null
        : new Lenis({
            lerp: 0.092,
            smoothWheel: true,
            syncTouch: false,
            autoRaf: true,
            prevent: (el) => el instanceof HTMLElement && el.matches('dialog,nav.open,select'),
          })
      if (document.querySelector('dialog[open]')) engine.current?.stop()
    }
    function jump(e: MouseEvent) {
      if (
        !engine.current ||
        e.defaultPrevented ||
        e.button ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey
      )
        return
      const anchor = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
      if (!anchor) return
      const dest = document.getElementById(anchor.hash.slice(1))
      if (!dest) return
      e.preventDefault()
      const offset = -document.querySelector('header')!.offsetHeight
      const distance = Math.abs(dest.getBoundingClientRect().top + offset)
      if (location.hash !== anchor.hash) history.pushState(null, '', anchor.hash)
      engine.current.scrollTo(dest, {
        offset,
        duration: Math.min(1.45, 0.62 + distance * 0.00014),
        easing: (t) => 1 - (1 - t) ** 4,
        onComplete: () => {
          if (!dest.hasAttribute('tabindex')) dest.tabIndex = -1
          dest.focus({ preventScroll: true })
        },
      })
    }
    setup()
    motion.addEventListener('change', setup)
    document.addEventListener('click', jump)
    return () => {
      document.removeEventListener('click', jump)
      motion.removeEventListener('change', setup)
      engine.current?.destroy()
    }
  }, [])
  useEffect(() => {
    if (modal) engine.current?.stop()
    else engine.current?.start()
  }, [modal])
}

// One native sticky stage per chapter. Fit the entire mobile route list above
// the pinned globe, even when the list and globe exceed the viewport together.
export function useChapter(
  root: RefObject<HTMLElement | null>,
  paint: (progress: number, reduced: boolean) => void,
) {
  const callback = useRef(paint)
  callback.current = paint
  useEffect(() => {
    const container = root.current!,
      pin = container.querySelector<HTMLElement>('.pin')!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0,
      progress = -1,
      previous = 0,
      visible = false,
      offset = 0,
      travel = 1
    const draw = (now: number) => {
      frame = 0
      const target = motion.matches
        ? 0
        : clamp((offset - container.getBoundingClientRect().top) / travel)
      const dt = Math.min(50, now - previous)
      previous = now
      // Dampen the camera itself on touch devices and for keyboard/page jumps.
      if (progress < 0 || motion.matches || Math.abs(progress - target) > 0.55) progress = target
      else progress += (target - progress) * (1 - Math.exp(-dt / 105))
      if (Math.abs(progress - target) < 0.000015) progress = target
      callback.current(progress, motion.matches)
      if (progress !== target) request()
    }
    function request() {
      if (!frame && visible) frame = requestAnimationFrame(draw)
    }
    const measure = () => {
      pin.style.setProperty('--pin-height', pin.offsetHeight + 'px')
      offset = parseFloat(getComputedStyle(pin).top) || 0
      travel = Math.max(1, container.offsetHeight - pin.offsetHeight)
      request()
    }
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting
        if (visible) measure()
      },
      { rootMargin: '300px' },
    )
    const ro = new ResizeObserver(measure)
    io.observe(container)
    ro.observe(container)
    ro.observe(pin)
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', measure)
    motion.addEventListener('change', measure)
    return () => {
      io.disconnect()
      ro.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', measure)
      motion.removeEventListener('change', measure)
    }
  }, [root])
}
