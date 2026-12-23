import { onUnmounted, ref } from 'vue'
import { cancelFrame, scheduleFrame } from '@/utils/raf'
import { getFixedOffsetY } from '@/utils/pointer'
import {
  SCROLL_ARM_PX,
  SCROLL_ZONE_SELECTOR,
  findUniScrollEl,
  revealVelocity,
  type Box,
} from '@/utils/dragScrollMath'

export { revealVelocity }

export interface DragScrollCommand {
  active: boolean
  seq: number
  originY: number | null
  belowSlop?: number
}

function isScrollport(el: HTMLElement) {
  const oy = getComputedStyle(el).overflowY
  if (oy !== 'auto' && oy !== 'scroll' && oy !== 'overlay' && oy !== 'hidden') return false
  return el.scrollHeight > el.clientHeight + 1
}

/** uni-app scroll-view 真正滚动的是内部 overflow 节点，不是 content（content 的 scrollTop 写不进去） */
export function scrollViewMain(inst: unknown): HTMLElement | null {
  if (typeof document === 'undefined') return null
  const host = inst as { $getMain?: () => HTMLElement | null; $el?: HTMLElement } | null
  if (host && typeof host === 'object') {
    if (typeof host.$getMain === 'function') {
      const main = host.$getMain()
      if (main && isScrollport(main)) return main
    }
    const root = host.$el ?? null
    if (root?.querySelectorAll) {
      const found = findUniScrollEl(root)
      if (found) return found
    }
  }
  return findUniScrollEl(document)
}

function nowMs() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

function contentBox(el: HTMLElement, dy: number): Box {
  const rect = el.getBoundingClientRect()
  return { top: rect.top - dy, bottom: rect.bottom - dy }
}

/**
 * 拖拽贴边时平滑滚动。
 * - H5：直接写 DOM scrollTop，不改 Vue 的 scroll-top，避免整页重绘
 * - App-Plus：逻辑层无 DOM，通过 bridgeCommand 交由视图层 renderjs 直接写 WebView DOM scrollTop
 */
export function useDragEdgeScroll(options: {
  getScrollEl: () => HTMLElement | null
  /** 手指低于滚动区底部这么多像素就停（周页底部坞） */
  belowSlop?: number
  /** 贴边真正滚了之后回调，便于拖拽重测投放区 */
  onScrolled?: (scrollTop: number) => void
}) {
  let lastScroll = 0
  let viewTop = 0
  let viewBottom = 0
  let lastClientY = 0
  let hasPointer = false
  /**
   * 起拖落点先记下，手指真正移动过再开滚，
   * 避免长按点在贴边带时自己先滑一截。
   */
  let armed = false
  let originY = 0
  let frameId: number | null = null
  let lastTs = 0
  let running = false
  let forcedOverflow: { el: HTMLElement; prev: string } | null = null
  let cmdSeq = 0

  const bridgeCommand = ref<DragScrollCommand>({
    active: false,
    seq: 0,
    originY: null,
    belowSlop: options.belowSlop,
  })

  function emitCommand(active: boolean, origin: number | null) {
    cmdSeq += 1
    bridgeCommand.value = {
      active,
      seq: cmdSeq,
      originY: origin,
      belowSlop: options.belowSlop,
    }
  }

  function readScroll() {
    const el = options.getScrollEl()
    if (el) lastScroll = el.scrollTop
    return lastScroll
  }

  function noteScroll(y: number) {
    lastScroll = y
  }

  function handleBridgeScroll(y: number) {
    if (typeof y !== 'number' || Number.isNaN(y)) return
    lastScroll = y
    options.onScrolled?.(lastScroll)
  }

  function notePointer(y: number) {
    if (!hasPointer) {
      lastClientY = y
      originY = y
      hasPointer = true
      armed = false
      if (running) emitCommand(true, y)
      return
    }
    lastClientY = y
    if (!armed && Math.abs(y - originY) >= SCROLL_ARM_PX) armed = true
  }

  function setMetrics(metrics: { top: number; bottom: number; scroll?: number }) {
    viewTop = metrics.top
    viewBottom = metrics.bottom
    if (metrics.scroll != null) lastScroll = metrics.scroll
  }

  function readPort(el: HTMLElement): Box | null {
    const dy = getFixedOffsetY()
    const box = contentBox(el, dy)
    let top = box.top
    let bottom = box.bottom
    try {
      const info = uni.getSystemInfoSync()
      if (info.windowHeight > 0) {
        top = Math.max(top, 0)
        bottom = Math.min(bottom, info.windowHeight)
      }
    } catch {
      /* 测量失败时用页面写进来的矩形 */
    }
    if (bottom > top + 1) return { top, bottom }
    if (viewBottom > viewTop) return { top: viewTop, bottom: viewBottom }
    return null
  }

  function readZones(el: HTMLElement): Box[] {
    const dy = getFixedOffsetY()
    const zones: Box[] = []
    el.querySelectorAll(SCROLL_ZONE_SELECTOR).forEach((node) => {
      const box = contentBox(node as HTMLElement, dy)
      if (box.bottom - box.top >= 1) zones.push(box)
    })
    return zones
  }

  function keepScrollable(el: HTMLElement) {
    const oy = getComputedStyle(el).overflowY
    if (oy !== 'hidden' && oy !== 'clip') return
    if (!forcedOverflow || forcedOverflow.el !== el) {
      forcedOverflow = { el, prev: el.style.overflowY }
    }
    el.style.overflowY = 'auto'
  }

  function restoreOverflow() {
    if (!forcedOverflow) return
    forcedOverflow.el.style.overflowY = forcedOverflow.prev
    forcedOverflow = null
  }

  function tick(ts?: number) {
    if (!running) return
    const now = typeof ts === 'number' ? ts : nowMs()
    const dt = lastTs ? Math.min(0.032, (now - lastTs) / 1000) : 0
    lastTs = now
    const el = options.getScrollEl()
    if (el && hasPointer && armed && dt) {
      keepScrollable(el)
      const port = readPort(el)
      const speed = port
        ? revealVelocity(
            lastClientY,
            port.top,
            port.bottom,
            readZones(el),
            options.belowSlop,
            originY,
          )
        : 0
      if (speed) {
        const max = Math.max(0, el.scrollHeight - el.clientHeight)
        const next = Math.max(0, Math.min(max, el.scrollTop + speed * dt))
        if (Math.abs(next - el.scrollTop) >= 0.25) {
          el.scrollTop = next
          lastScroll = el.scrollTop
          options.onScrolled?.(lastScroll)
        }
      }
    }
    frameId = scheduleFrame(tick)
  }

  function start() {
    if (running) return
    running = true
    hasPointer = false
    armed = false
    lastTs = 0
    emitCommand(true, null)
    // 仅在存在 DOM（H5）时启逻辑层 RAF；App-Plus 交由视图层 renderjs 跑原生 60fps RAF
    if (typeof document !== 'undefined') {
      frameId = scheduleFrame(tick)
    }
  }

  function stop() {
    if (!running && !bridgeCommand.value.active) return
    running = false
    hasPointer = false
    armed = false
    emitCommand(false, null)
    if (frameId != null) cancelFrame(frameId)
    frameId = null
    lastTs = 0
    restoreOverflow()
    const el = options.getScrollEl()
    if (el) lastScroll = el.scrollTop
  }

  onUnmounted(stop)

  return {
    bridgeCommand,
    readScroll,
    noteScroll,
    handleBridgeScroll,
    notePointer,
    setMetrics,
    start,
    stop,
  }
}
