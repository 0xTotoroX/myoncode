/**
 * [INPUT]: 共享 UI 控件、Lucide SVG；依赖 @/lib/background-audio 的全局歌单状态，依赖 @/lib/locale 与 @/lib/copy 的双语文案，依赖 @/lib/utils 的类名合并，依赖 motion.css 的 control/popover 动效合同。
 * [OUTPUT]: 对外提供 BackgroundMusicToggle 组件，包含紧凑播放开关、悬停播放器桥接层、当前曲目、上一首、下一首与点击压入反馈。
 * [POS]: components 的共享背景音乐控件，被登录页工具区和 authenticated top bar 复用，只表达播放、暂停与拦截状态，不拥有 audio 实例。
 * [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
 */
import { Button } from '@/components/ui/button'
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
        <Button variant="ghost" size="content"
          aria-controls={playerId}
          aria-disabled={unavailable}
          aria-expanded={isPlayerOpen}
          aria-label={ariaLabel}
          aria-pressed={isAudioPressed(status)}
          className={cn(
            't-control-press inline-flex shrink-0 items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-60',
            className,
          )}
          data-audio-status={status}
          data-testid="background-music-toggle"
          disabled={unavailable}
          onClick={() => void toggle()}
          title={ariaLabel}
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
              className="t-audio-popover t-popover fixed right-0 top-[68px] z-50 w-[min(19rem,calc(100vw-1rem))] border-b border-l border-[var(--ff-border-default)] bg-[color:color-mix(in_srgb,var(--ff-surface-panel)_54%,transparent)] px-5 pb-5 pt-4 text-[var(--ff-text-primary)] shadow-[0_22px_55px_rgba(0,0,0,0.34)] backdrop-blur-xl supports-[backdrop-filter]:bg-[color:color-mix(in_srgb,var(--ff-surface-panel)_44%,transparent)]"
              data-testid="background-music-hover-player"
              id={playerId}
              ref={panelRef}
              role="dialog"
            >
              <div className="absolute left-0 top-0 h-16 w-[2px] bg-[var(--ff-accent-primary)]" />
              <div className="font-[var(--ff-font-mono)] text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--ff-accent-text)]">
                Audio
              </div>
              <div
                aria-label={`${trackLabel}: ${currentTrack.title}`}
                className="mt-3 border-y border-[var(--ff-border-default)] py-3 font-[var(--ff-font-display)] text-lg font-black leading-tight"
                data-testid="background-music-current-track"
                title={currentTrack.title}
              >
                {currentTrack.title}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button variant="outline" size="content"
                  aria-label={previousLabel}
                  className="t-control-press inline-flex h-12 items-center justify-center border border-[var(--ff-border-default)] bg-[var(--ff-surface-inset)] text-current transition-colors hover:border-[var(--ff-accent-primary)] hover:text-[var(--ff-accent-text)] disabled:cursor-not-allowed disabled:opacity-35"
                  disabled={trackControlsDisabled}
                  onClick={() => void previousTrack()}
                  title={previousLabel}
                  type="button"
                >
                  <SkipBackIcon className="size-[21px]" aria-hidden="true" />
                </Button>
                <Button variant="outline" size="content"
                  aria-label={nextLabel}
                  className="t-control-press inline-flex h-12 items-center justify-center border border-[var(--ff-border-default)] bg-[var(--ff-surface-inset)] text-current transition-colors hover:border-[var(--ff-accent-primary)] hover:text-[var(--ff-accent-text)] disabled:cursor-not-allowed disabled:opacity-35"
                  disabled={trackControlsDisabled}
                  onClick={() => void nextTrack()}
                  title={nextLabel}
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
      <Button variant="ghost" size="content"
        aria-disabled={unavailable}
        aria-label={ariaLabel}
        aria-pressed={isAudioPressed(status)}
        className={cn(
          't-control-press inline-flex shrink-0 items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
        data-audio-status={status}
        data-testid="background-music-toggle"
        disabled={unavailable}
        onClick={() => void toggle()}
        title={ariaLabel}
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
      <Button variant="outline" size="content"
        aria-label={previousLabel}
        className="t-control-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--ff-radius-sm)] border border-current text-current opacity-75 transition-opacity hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-35"
        disabled={trackControlsDisabled}
        onClick={() => void previousTrack()}
        title={previousLabel}
        type="button"
      >
        <SkipBackIcon className="size-[20px]" aria-hidden="true" />
      </Button>
      <Button variant="outline" size="content"
        aria-label={nextLabel}
        className="t-control-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--ff-radius-sm)] border border-current text-current opacity-75 transition-opacity hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-35"
        disabled={trackControlsDisabled}
        onClick={() => void nextTrack()}
        title={nextLabel}
        type="button"
      >
        <SkipForwardIcon className="size-[20px]" aria-hidden="true" />
      </Button>
    </div>
  )
}
