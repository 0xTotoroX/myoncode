/**
 * [INPUT]: 指针位置和 reduced-motion 偏好。
 * [OUTPUT]: useGlassLight 的事件处理器；每帧最多更新一次局部反光位置。
 * [POS]: 导航和常规玻璃按钮共享；不触发 React 重渲染，不影响触屏点击。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { useEffect, useRef, type PointerEvent } from 'react'

export function useGlassLight() {
  const frame = useRef<number | null>(null)
  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current) }, [])
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const element = event.currentTarget
    const rect = element.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 100
    const y = ((event.clientY - rect.top) / rect.height) * 100
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      element.style.setProperty('--ff-light-x', `${x.toFixed(1)}%`)
      element.style.setProperty('--ff-light-y', `${y.toFixed(1)}%`)
      frame.current = null
    })
  }
  return { onPointerMove }
}
