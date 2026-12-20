import { useCallback, useEffect, useMemo, useRef, type PointerEvent as RPointerEvent } from 'react'

export interface Cam { x: number; y: number; k: number }
const BOUNDS = { x0: -1000, x1: 1000, y0: 60, y1: 1180 }
const MAX = 2.2
const HOME = { x: 0, y: 596 }
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** 相機狀態直接寫進 DOM transform，平移縮放時不觸發 React 重新渲染 */
export function useCamera(insets: () => { right: number; bottom: number }) {
  const viewport = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const cam = useRef<Cam>({ ...HOME, k: 0.6 })
  const raf = useRef(0)
  const settle = useRef(0)
  const moved = useRef(false)
  const getInsets = useRef(insets)
  getInsets.current = insets

  const api = useMemo(() => {
    const size = () => ({ w: viewport.current?.clientWidth || innerWidth, h: viewport.current?.clientHeight || innerHeight })
    const fit = () => { const { w, h } = size(); return Math.min(w / 2500, h / 1420) }
    const min = () => Math.min(0.5, fit() * 0.92)
    const apply = (next: Cam) => {
      const k = Math.max(min(), Math.min(MAX, next.k))
      const c = { k, x: Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, next.x)), y: Math.max(BOUNDS.y0, Math.min(BOUNDS.y1, next.y)) }
      cam.current = c
      const el = world.current
      if (!el) return
      const { w, h } = size()
      // 移動中交給合成器；停下後移除 will-change，讓瀏覽器以清晰解析度重繪
      el.style.willChange = 'transform'
      el.style.transform = `translate(${w / 2 - c.x * k}px, ${h / 2 - c.y * k}px) scale(${k})`
      el.style.setProperty('--inv', String(1 / k))
      clearTimeout(settle.current)
      settle.current = window.setTimeout(() => { el.style.willChange = 'auto' }, 180)
    }
    const stop = () => cancelAnimationFrame(raf.current)
    const flyTo = (to: Cam, ms = 700) => {
      stop()
      if (reduced()) { apply(to); return }
      const from = { ...cam.current }, t0 = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - t0) / ms)), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
        apply({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, k: from.k * (to.k / from.k) ** e })
        if (t < 1) raf.current = requestAnimationFrame(tick)
      }
      raf.current = requestAnimationFrame(tick)
    }
    const home = (): Cam => ({ ...HOME, k: Math.max(fit() * 1.06, Math.min(0.44, fit() * 2.8)) })
    const zoomAt = (px: number, py: number, factor: number) => {
      const { w, h } = size(), c = cam.current
      const k = Math.max(min(), Math.min(MAX, c.k * factor))
      const wx = c.x + (px - w / 2) / c.k, wy = c.y + (py - h / 2) / c.k
      apply({ k, x: wx - (px - w / 2) / k, y: wy - (py - h / 2) / k })
    }
    /** 讓世界座標 (x,y) 落在未被面板遮住區域的中央 */
    const focus = (x: number, y: number, k: number, ms?: number) => {
      const { right, bottom } = getInsets.current()
      flyTo({ x: x + right / 2 / k, y: y + bottom / 2 / k, k }, ms)
    }
    return { apply, flyTo, stop, home, zoomAt, focus, reset: () => flyTo(home()), zoom: (f: number) => flyTo({ ...cam.current, k: cam.current.k * f }, 260) }
  }, [])

  useEffect(() => {
    const el = viewport.current!
    api.apply(api.home())
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      api.stop()
      const r = el.getBoundingClientRect()
      api.zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? 0.008 : 0.0016)))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    let w = el.clientWidth
    const ro = new ResizeObserver(() => { const changed = el.clientWidth !== w; w = el.clientWidth; api.apply(changed ? api.home() : cam.current) })
    ro.observe(el)
    return () => { el.removeEventListener('wheel', onWheel); ro.disconnect(); api.stop(); clearTimeout(settle.current) }
  }, [api])

  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const start = useRef({ x: 0, y: 0 })
  const velocity = useRef({ x: 0, y: 0, t: 0 })

  const onPointerDown = useCallback((e: RPointerEvent) => {
    if (e.button > 0) return
    api.stop()
    if (!pointers.current.size) { moved.current = false; start.current = { x: e.clientX, y: e.clientY } } else moved.current = true
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    velocity.current = { x: 0, y: 0, t: performance.now() }
  }, [api])

  const onPointerMove = useCallback((e: RPointerEvent) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    const c = cam.current
    if (pointers.current.size === 2) {
      const other = [...pointers.current].find(([id]) => id !== e.pointerId)![1]
      const before = Math.hypot(prev.x - other.x, prev.y - other.y), after = Math.hypot(e.clientX - other.x, e.clientY - other.y)
      const r = viewport.current!.getBoundingClientRect()
      api.apply({ ...c, x: c.x - (e.clientX - prev.x) / 2 / c.k, y: c.y - (e.clientY - prev.y) / 2 / c.k })
      if (before > 0) api.zoomAt((e.clientX + other.x) / 2 - r.left, (e.clientY + other.y) / 2 - r.top, after / before)
    } else if (pointers.current.size === 1) {
      if (!moved.current) {
        if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) < 6) return
        moved.current = true
        // 超過門檻才擷取指標，單純點擊仍會送到建築或標籤
        viewport.current?.setPointerCapture(e.pointerId)
      }
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y, now = performance.now(), dt = Math.max(1, now - velocity.current.t)
      velocity.current = { x: velocity.current.x * 0.6 + (dx / dt) * 0.4, y: velocity.current.y * 0.6 + (dy / dt) * 0.4, t: now }
      api.apply({ ...c, x: c.x - dx / c.k, y: c.y - dy / c.k })
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }, [api])

  const onPointerUp = useCallback((e: RPointerEvent) => {
    if (!pointers.current.delete(e.pointerId) || pointers.current.size || !moved.current) return
    let { x, y } = velocity.current
    if (performance.now() - velocity.current.t > 60 || reduced()) return
    let last = performance.now()
    const glide = (now: number) => {
      const dt = Math.min(40, Math.max(0, now - last)), f = Math.exp(-dt / 160)
      last = now; x *= f; y *= f
      const c = cam.current
      api.apply({ ...c, x: c.x - (x * dt) / c.k, y: c.y - (y * dt) / c.k })
      if (Math.hypot(x, y) > 0.02) raf.current = requestAnimationFrame(glide)
    }
    raf.current = requestAnimationFrame(glide)
  }, [api])

  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return
    const c = cam.current, step = 120 / c.k
    const pan: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    if (pan[e.key]) api.flyTo({ ...c, x: c.x + pan[e.key][0], y: c.y + pan[e.key][1] }, 180)
    else if (e.key === '+' || e.key === '=') api.zoom(1.3)
    else if (e.key === '-') api.zoom(1 / 1.3)
    else if (e.key === '0') api.reset()
    else return
    e.preventDefault()
  }, [api])

  return { viewport, world, api, cam, wasDragged: () => moved.current, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onKeyDown } }
}
