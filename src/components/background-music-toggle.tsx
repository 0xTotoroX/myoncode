/**
 * [INPUT]: 共享 UI 控件、Lucide SVG；依赖 @/lib/background-audio 的全局歌单状态，依赖 @/lib/locale 与 @/lib/copy 的双语文案，依赖 @/lib/utils 的类名合并，使用 Pearl 控件材质。
 * [OUTPUT]: 对外提供 BackgroundMusicToggle 组件，包含紧凑播放开关、悬停播放器桥接层、当前曲目、上一首、下一首与点击压入反馈。
 * [POS]: components 的共享背景音乐控件，被登录页工具区和 产品账户工具区 复用，只表达播放、暂停与拦截状态，不拥有 audio 实例。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button } from '@/design-system'
import { LoaderCircle as LoaderCircleIcon, VolumeX as VolumeXIcon, Pause as PauseIcon, Play as PlayIcon, SkipBack as SkipBackIcon, SkipForward as SkipForwardIcon, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

import { getCopy, copy } from '@/lib/copy'
import { useBackgroundAudio, type BackgroundAudioStatus } from '@/lib/background-audio'
import { useLocale } from '@/lib/locale'
import { cn } from '@/lib/utils'

type BackgroundMusicToggleProps = {
  className?: string
  iconClassName?: string
  layout?: 'compact' | 'inline'
  showLabel?: boolean
}

const iconByStatus: Record<BackgroundAudioStatus, LucideIcon> = {
  blocked: PlayIcon,
  idle: PauseIcon,
  loading: LoaderCircleIcon,
  paused: PlayIcon,
  playing: PauseIcon,
  unavailable: VolumeXIcon,
}

function isAudioPressed(status: BackgroundAudioStatus) {
  return status === 'idle' || status === 'loading' || status === 'playing'
}

function containsPointer(element: HTMLElement | null, event: PointerEvent) {
  if (!element) {
    return false
  }

  const rect = element.getBoundingClientRect()
  return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom
}

export function BackgroundMusicToggle({
  className,
  iconClassName,
  layout = 'inline',
  showLabel = false,
}: BackgroundMusicToggleProps) {
  const playerId = useId()
  const bridgeRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const [isPlayerOpen, setIsPlayerOpen] = useState(false)
  const { locale } = useLocale()
  const { currentTrack, nextTrack, previousTrack, status, toggle, tracks } = useBackgroundAudio()
  const ariaLabel = getCopy(copy.backgroundAudio.aria[status], locale)
  const label = getCopy(copy.backgroundAudio.control, locale)
  const nextLabel = getCopy(copy.backgroundAudio.next, locale)
  const previousLabel = getCopy(copy.backgroundAudio.previous, locale)
  const trackLabel = getCopy(copy.backgroundAudio.track, locale)
  const unavailable = status === 'unavailable'
  const trackControlsDisabled = tracks.length < 2
  const StatusIcon = iconByStatus[status]
  const icon = (
    <StatusIcon className={cn('shrink-0 size-[24px]', iconClassName)} aria-hidden="true" />
  )

  useEffect(() => {
    if (!isPlayerOpen || layout !== 'compact') {
      return
    }

    const closeWhenPointerLeavesPlayer = (event: PointerEvent) => {
      const isInsidePlayer =
        containsPointer(rootRef.current, event) ||
        containsPointer(bridgeRef.current, event) ||
        containsPointer(panelRef.current, event)

      if (!isInsidePlayer) {
        setIsPlayerOpen(false)
      }
    }

    window.addEventListener('pointermove', closeWhenPointerLeavesPlayer)
    return () => window.removeEventListener('pointermove', closeWhenPointerLeavesPlayer)
  }, [isPlayerOpen, layout])

  if (layout === 'compact') {
    return (
      <div
        className="relative inline-flex shrink-0"
        data-background-music-layout="compact"
        data-testid="background-music-control"
        onBlur={(event) => {
          const nextFocusedNode = event.relatedTarget instanceof Node ? event.relatedTarget : null

          if (!event.currentTarget.contains(nextFocusedNode)) {
            setIsPlayerOpen(false)
          }
        }}
        onFocus={() => setIsPlayerOpen(true)}
        onPointerEnter={() => setIsPlayerOpen(true)}
        ref={rootRef}
      >
        <Button kind="ghost"
          aria-controls={playerId}
          aria-disabled={unavailable}
          aria-expanded={isPlayerOpen}
          aria-label={ariaLabel}
          aria-pressed={isAudioPressed(status)}
          className={cn(
            'inline-flex shrink-0 items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-60',
            className,
          )}
          data-audio-status={status}
          data-testid="background-music-toggle"
          isDisabled={unavailable}
          onPress={() => void toggle()}

          type="button"
        >
          {icon}
          <span className="sr-only">{ariaLabel}</span>
        </Button>
        {isPlayerOpen ? (
          <>
            <div
              aria-hidden="true"
              className="fixed right-0 top-[56px] z-50 h-3 w-[min(19rem,calc(100vw-1rem))]"
              data-testid="background-music-hover-bridge"
              ref={bridgeRef}
            />
            <div
              aria-label={label}
              className="pearl-audio-popover"
              data-testid="background-music-hover-player"
              id={playerId}
              ref={panelRef}
              role="dialog"
            >
              <div
                aria-label={`${trackLabel}: ${currentTrack.title}`}
                className="py-2 text-lg font-semibold leading-snug"
                data-testid="background-music-current-track"
                title={currentTrack.title}
              >
                {currentTrack.title}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button kind="secondary"
                  aria-label={previousLabel}
                  className="pearl-icon-button"
                  isDisabled={trackControlsDisabled}
                  onPress={() => void previousTrack()}

                  type="button"
                >
                  <SkipBackIcon className="size-[21px]" aria-hidden="true" />
                </Button>
                <Button kind="secondary"
                  aria-label={nextLabel}
                  className="pearl-icon-button"
                  isDisabled={trackControlsDisabled}
                  onPress={() => void nextTrack()}

                  type="button"
                >
                  <SkipForwardIcon className="size-[21px]" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </>
        ) : null}
      </div>
    )
  }

  return (
    <div className="inline-flex min-w-0 shrink-0 items-center gap-1" data-testid="background-music-control">
      <Button kind="ghost"
        aria-disabled={unavailable}
        aria-label={ariaLabel}
        aria-pressed={isAudioPressed(status)}
        className={cn(
          'inline-flex shrink-0 items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
        data-audio-status={status}
        data-testid="background-music-toggle"
        isDisabled={unavailable}
        onPress={() => void toggle()}

        type="button"
      >
        {icon}
        {showLabel ? <span className="whitespace-nowrap">{label}</span> : <span className="sr-only">{ariaLabel}</span>}
      </Button>
      <span
        aria-label={`${trackLabel}: ${currentTrack.title}`}
        className="max-w-[10rem] truncate whitespace-nowrap px-1 text-xs font-semibold leading-none text-current opacity-80"
        data-testid="background-music-current-track"
        title={currentTrack.title}
      >
        {currentTrack.title}
      </span>
      <Button kind="secondary"
        aria-label={previousLabel}
        className="pearl-icon-button"
        isDisabled={trackControlsDisabled}
        onPress={() => void previousTrack()}

        type="button"
      >
        <SkipBackIcon className="size-[20px]" aria-hidden="true" />
      </Button>
      <Button kind="secondary"
        aria-label={nextLabel}
        className="pearl-icon-button"
        isDisabled={trackControlsDisabled}
        onPress={() => void nextTrack()}

        type="button"
      >
        <SkipForwardIcon className="size-[20px]" aria-hidden="true" />
      </Button>
    </div>
  )
}
