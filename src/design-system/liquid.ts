/** [INPUT]: enabled、指针与动态偏好。[OUTPUT]: 局部光泽缓动。[POS]: Pearl 公共控件，历史快照使用归档内的副本，停用/卸载清理。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md */
import { useEffect } from 'react'

// Only the small decorative light follows the pointer; labels and hit areas stay fixed.
export function useLiquidLight(enabled = true) {
  useEffect(() => {
    if (!enabled || typeof matchMedia === 'undefined') return
    const preference = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (prefers-reduced-transparency: no-preference)')
    const selector = '.button-primary,.button-secondary,.glass-link,.round-link,.topbar .icon-button,.glass-navigation,.mobile-nav,.segmented-control'
    let active: HTMLElement | null = null
    let frame = 0
    let current = 35
    let target = 35
    let last = 0
    const clear = () => {
      cancelAnimationFrame(frame)
      frame = 0
      active?.style.removeProperty('--light-x')
      active = null
    }
    const tick = (now: number) => {
      if (!active?.isConnected || !preference.matches) { clear(); return }
      const dt = Math.min(now - last || 16, 40)
      last = now
      current += (target - current) * (1 - Math.exp(-dt / 75))
      active.style.setProperty('--light-x', `${current.toFixed(2)}%`)
      if (Math.abs(target - current) > .1) frame = requestAnimationFrame(tick)
      else frame = 0
    }
    const settle = () => {
      target = 35
      if (active && !frame) { last = performance.now(); frame = requestAnimationFrame(tick) }
    }
    const move = (event: PointerEvent) => {
      if (!preference.matches || event.pointerType !== 'mouse') return
      const element = event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null
      if (!element || element.matches('[disabled],[data-disabled]')) { settle(); return }
      if (active !== element) { clear(); active = element; current = 35 }
      const box = element.getBoundingClientRect()
      target = 12 + Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)) * 76
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick) }
    }
    document.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', settle)
    window.addEventListener('blur', clear)
    preference.addEventListener('change', clear)
    return () => {
      clear()
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', settle)
      window.removeEventListener('blur', clear)
      preference.removeEventListener('change', clear)
    }
  }, [enabled])
}
