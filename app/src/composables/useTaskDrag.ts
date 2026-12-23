import { ref, type Ref, getCurrentInstance, onUnmounted } from 'vue'
import { formatDate, getWeekDates } from '@/utils/date'
import { getScheduleHours } from '@/utils/timeSlots'
import { hideDragOverlay, moveDragOverlay, showDragOverlay } from '@/composables/useDragOverlay'
import { showToast } from '@/composables/useToast'
import { cancelFrame, scheduleFrame } from '@/utils/raf'
import { getFixedOffsetY, isDomPointerEvent, refreshFixedOffsetY, toFixedY } from '@/utils/pointer'

const LONG_PRESS_MS = 480
/** 安卓触控噪声大，过小会导致长按起不来 */
const MOVE_CANCEL_PX = 28
const DROP_CHECK_MS = 32

export type DragItem =
  | { kind: 'daily'; id: string; title: string; hour: number | null }
  | { kind: 'weekly'; id: string; title: string }

export type DropResult =
  | { zone: 'hour'; hour: number }
  | { zone: 'pending' }
  | { zone: 'day'; date: string }
  | { zone: 'role'; roleId: string }

type DragOptions =
  | {
      zones: 'schedule'
      measureHours?: boolean
      onDragMove?: (clientX: number, clientY: number) => boolean
      getScrollTop?: () => number
    }
  | {
      zones: 'weekDays'
      weekKey: Ref<string>
      roleIds?: Ref<string[]>
      getScrollTop?: () => number
      onDragMove?: (clientX: number, clientY: number) => boolean
    }

type ZoneRect = {
  top: number
  bottom: number
  left: number
  right: number
  result: DropResult
}

type CachedViewport = {
  windowWidth: number
  windowHeight: number
}

function getViewportPoint(e: any, getScrollTop?: () => number): { x: number; y: number } {
  const t = e.touches?.[0] ?? e.changedTouches?.[0] ?? e.detail ?? e
  if (!t) return { x: 0, y: 0 }

  // 原生 document 事件未减顶栏，减回后才和 uni 事件、boundingClientRect 同一原点
  const dy = isDomPointerEvent(e) ? getFixedOffsetY() : 0

  if (t.clientX != null && t.clientY != null) {
    return { x: Number(t.clientX), y: Number(t.clientY) - dy }
  }

  if (t.pageX != null && t.pageY != null) {
    const scrollTop = getScrollTop?.() ?? 0
    return { x: Number(t.pageX), y: Number(t.pageY) - scrollTop - dy }
  }

  return { x: Number(t.x ?? 0), y: Number(t.y ?? 0) }
}

export function useTaskDrag(
  onDrop: (item: DragItem, target: DropResult) => void,
  options: DragOptions = { zones: 'schedule' }
) {
  const pageInstance = getCurrentInstance()
  const scheduleHours = getScheduleHours()
  const dragging = ref<DragItem | null>(null)
  const pressing = ref(false)
  const pressingId = ref<string | null>(null)
  const settlingId = ref<string | null>(null)
  const dropTarget = ref<DropResult | undefined>(undefined)
  const wasDragging = ref(false)

  const rowRects = ref<ZoneRect[]>([])
  let pressTimer: ReturnType<typeof setTimeout> | null = null
  let pressListenBound = false
  let pendingItem: DragItem | null = null
  let startX = 0
  let startY = 0
  let globalBound = false
  let lastClientX = 0
  let lastClientY = 0
  let pendingX = 0
  let pendingY = 0
  let remeasureTimer: ReturnType<typeof setTimeout> | null = null
  let cachedViewport: CachedViewport | null = null
  let rafId: number | null = null
  let lastDropCheckAt = 0
  let settleTimer: ReturnType<typeof setTimeout> | null = null
  /** 测量 rowRects 时的 scrollTop，滚动后用差值修正命中，避免落到旧时段 */
  let scrollAtMeasure = 0
  /** 本轮拖拽是否已至少成功测过一次投放区；未测完不用 fallback 瞎猜 */
  let zonesReady = false

  function triggerSettle(id: string) {
    settlingId.value = id
    if (settleTimer) clearTimeout(settleTimer)
    settleTimer = setTimeout(() => {
      settlingId.value = null
      settleTimer = null
    }, 250)
  }

  function readScrollTop(): number {
    if (options.zones === 'schedule' || options.zones === 'weekDays') {
      return options.getScrollTop?.() ?? 0
    }
    return 0
  }

  function cacheViewport() {
    const { windowWidth, windowHeight } = uni.getSystemInfoSync()
    cachedViewport = { windowWidth, windowHeight }
  }

  function getViewport(): CachedViewport {
    if (!cachedViewport) cacheViewport()
    return cachedViewport!
  }

  function measureRows(): Promise<void> {
    return new Promise((resolve) => {
      const query = uni.createSelectorQuery()
      if (pageInstance?.proxy) {
        query.in(pageInstance.proxy)
      }

      const keys: string[] = []

      if (options.zones === 'schedule') {
        const measureHours = options.measureHours !== false
        if (measureHours) {
          scheduleHours.forEach((h) => {
            query.select(`#slot-${h}`).boundingClientRect()
            keys.push(`hour-${h}`)
          })
        }
        query.select('#slot-pending').boundingClientRect()
        keys.push('pending')
      } else {
        for (let i = 0; i < 7; i++) {
          query.select(`#slot-day-${i}`).boundingClientRect()
          keys.push(`day-${i}`)
        }
        if (options.zones === 'weekDays' && options.roleIds?.value) {
          for (const roleId of options.roleIds.value) {
            query.select(`#slot-role-${roleId}`).boundingClientRect()
            keys.push(`role-${roleId}`)
          }
        }
      }

      query.exec((results: UniApp.NodeInfo[] | null) => {
        const rects: ZoneRect[] = []
        ;(results ?? []).forEach((rect, i) => {
          if (!rect || rect.top == null || rect.bottom == null) return
          const key = keys[i]
          let result: DropResult | null = null
          if (key === 'pending') {
            result = { zone: 'pending' }
          } else if (key.startsWith('hour-')) {
            result = { zone: 'hour', hour: Number(key.slice(5)) }
          } else if (key.startsWith('day-') && options.zones === 'weekDays') {
            const dates = getWeekDates(options.weekKey.value)
            const idx = Number(key.slice(4))
            result = { zone: 'day', date: formatDate(dates[idx]) }
          } else if (key.startsWith('role-')) {
            result = { zone: 'role', roleId: key.slice(5) }
          }
          if (result) {
            rects.push({
              top: rect.top,
              bottom: rect.bottom,
              left: rect.left ?? 0,
              right: rect.right ?? getViewport().windowWidth,
              result,
            })
          }
        })
        rowRects.value = rects
        scrollAtMeasure = readScrollTop()
        if (rects.length) zonesReady = true
        resolve()
      })
    })
  }

  function fallbackScheduleTarget(clientX: number, clientY: number): DropResult | undefined {
    if (options.zones !== 'schedule') return undefined
    const { windowWidth, windowHeight } = getViewport()

    const pendingRect = rowRects.value.find((r) => r.result.zone === 'pending')
    if (pendingRect && clientY >= pendingRect.top && clientY <= pendingRect.bottom) {
      return { zone: 'pending' }
    }

    const hourRects = rowRects.value
      .filter((r) => r.result.zone === 'hour')
      .sort((a, b) => a.top - b.top)

    const minHour = scheduleHours[0]
    const maxHour = scheduleHours[scheduleHours.length - 1]
    const clampHour = (hour: number) => Math.max(minHour, Math.min(maxHour, hour))

    if (hourRects.length >= 2) {
      const avgH = (hourRects[hourRects.length - 1].top - hourRects[0].top) / (hourRects.length - 1)
      const firstHour = (hourRects[0].result as { zone: 'hour'; hour: number }).hour
      if (!(avgH > 0)) return { zone: 'hour', hour: firstHour }
      const idx = Math.round((clientY - hourRects[0].top) / avgH)
      return { zone: 'hour', hour: clampHour(firstHour + idx) }
    }

    if (hourRects.length === 1) {
      const h = (hourRects[0].result as { zone: 'hour'; hour: number }).hour
      if (clientY < hourRects[0].top) return { zone: 'hour', hour: clampHour(h - 1) }
      if (clientY > hourRects[0].bottom) return { zone: 'hour', hour: clampHour(h + 1) }
      return { zone: 'hour', hour: h }
    }

    if (clientY < 80 || clientX < 0 || clientX > windowWidth) return undefined
    // 应急路径常量：按 112rpx 行高 + 虚线收集箱布局的比例估位；上方测得的 rect 才是权威
    const tableTop = windowHeight * 0.42
    const tableBottom = windowHeight - 56
    if (clientY < tableTop) return { zone: 'pending' }
    if (clientY > tableBottom) return { zone: 'hour', hour: scheduleHours[scheduleHours.length - 1] }
    const ratio = (clientY - tableTop) / (tableBottom - tableTop)
    const idx = Math.min(
      scheduleHours.length - 1,
      Math.max(0, Math.floor(ratio * scheduleHours.length))
    )
    return { zone: 'hour', hour: scheduleHours[idx] }
  }

  /** 列表滚过之后，旧 rect 相对视口上移了 scroll 差值 */
  function adjustY(clientY: number): number {
    return clientY + (readScrollTop() - scrollAtMeasure)
  }

  function findDropTarget(clientX: number, clientY: number): DropResult | undefined {
    clientY = adjustY(clientY)
    for (const rect of rowRects.value) {
      if (
        clientY >= rect.top &&
        clientY <= rect.bottom &&
        clientX >= rect.left &&
        clientX <= rect.right
      ) {
        return rect.result
      }
    }
    // 测量未完成时不估时段，避免松手落错格
    if (!zonesReady || !rowRects.value.length) return undefined
    return fallbackScheduleTarget(clientX, clientY)
  }

  function scheduleRemeasure() {
    if (remeasureTimer || !dragging.value) return
    remeasureTimer = setTimeout(async () => {
      remeasureTimer = null
      if (!dragging.value) return
      await measureRows()
      const target = findDropTarget(lastClientX, lastClientY)
      if (target !== undefined) dropTarget.value = target
    }, 48)
  }

  function bindGlobalListeners() {
    if (globalBound || typeof document === 'undefined') return
    globalBound = true
    // capture：赶在 scroll-view 把事件停掉之前取消原生滚动，否则和步进 scroll-top 对打
    document.addEventListener('touchmove', onGlobalMove, { passive: false, capture: true })
    document.addEventListener('touchend', onGlobalEnd)
    document.addEventListener('touchcancel', onGlobalEnd)
    document.addEventListener('mousemove', onGlobalMove)
    document.addEventListener('mouseup', onGlobalEnd)
  }

  function unbindGlobalListeners() {
    if (!globalBound || typeof document === 'undefined') return
    globalBound = false
    document.removeEventListener('touchmove', onGlobalMove, { capture: true })
    document.removeEventListener('touchend', onGlobalEnd)
    document.removeEventListener('touchcancel', onGlobalEnd)
    document.removeEventListener('mousemove', onGlobalMove)
    document.removeEventListener('mouseup', onGlobalEnd)
  }

  function onGlobalMove(e: Event) {
    if (!dragging.value) return
    if (e.type === 'touchmove' && e.cancelable) e.preventDefault()
    updateDragPosition(e)
  }

  function onGlobalEnd() {
    if (dragging.value) finishDrag()
    else cancelPress()
  }

  function startDrag(item: DragItem, x: number, y: number) {
    pressing.value = false
    pressingId.value = null
    clearPressTimer()
    cacheViewport()
    scrollAtMeasure = readScrollTop()
    zonesReady = false
    rowRects.value = []
    dragging.value = item
    wasDragging.value = true
    bindGlobalListeners()
    // 把长按位置交给贴边滚动。不传的话 Y 会是 0，列表会自己滚到顶
    options.onDragMove?.(x, y)

    const weekly = item.kind === 'weekly'
    showDragOverlay(item.title, x, toFixedY(y), weekly)

    // 先保持自身落点，等测量完成后再更新；避免 fallback 瞎猜
    if (item.kind === 'daily') {
      dropTarget.value =
        item.hour == null ? { zone: 'pending' } : { zone: 'hour', hour: item.hour }
    } else {
      dropTarget.value = undefined
    }

    void measureRows().then(() => {
      if (!dragging.value) return
      const hit = findDropTarget(lastClientX, lastClientY)
      if (hit !== undefined) setDropTargetIfChanged(hit)
    })

    // #ifdef APP-PLUS
    uni.vibrateShort({})
    // #endif
  }

  function setDropTargetIfChanged(target: DropResult | undefined) {
    if (target === undefined) return
    const cur = dropTarget.value
    if (cur && targetsEqual(cur, target)) return
    dropTarget.value = target
  }

  function pointFromEvent(e: any) {
    const getScrollTop =
      options.zones === 'schedule' || options.zones === 'weekDays'
        ? options.getScrollTop
        : undefined
    return getViewportPoint(e, getScrollTop)
  }

  function processDropCheck(x: number, y: number) {
    if (!dragging.value) return

    let scrolled = false
    if (options.onDragMove) {
      scrolled = options.onDragMove(x, y)
    }
    if (scrolled) scheduleRemeasure()

    const now = Date.now()
    if (now - lastDropCheckAt >= DROP_CHECK_MS) {
      lastDropCheckAt = now
      setDropTargetIfChanged(findDropTarget(x, y))
    }
  }

  function updateDragPosition(e: any) {
    if (!dragging.value) return
    const p = pointFromEvent(e)
    lastClientX = p.x
    lastClientY = p.y
    pendingX = p.x
    pendingY = p.y

    // ghost 用 position:fixed，要把内容区坐标补回顶栏高度
    moveDragOverlay(p.x, toFixedY(p.y))

    // drop 检测和自动滚动节流到 RAF
    if (rafId != null) return
    rafId = scheduleFrame(() => {
      rafId = null
      processDropCheck(pendingX, pendingY)
    })
  }

  function clearPressTimer() {
    if (pressTimer) {
      clearTimeout(pressTimer)
      pressTimer = null
    }
    pendingItem = null
    pressing.value = false
    pressingId.value = null
    unbindPressListeners()
  }

  function cancelPress() {
    clearPressTimer()
  }

  function onPressTouchMove(e: Event) {
    if (!pressTimer || dragging.value) return
    const p = pointFromEvent(e)
    lastClientX = p.x
    lastClientY = p.y
    const dx = Math.abs(p.x - startX)
    const dy = Math.abs(p.y - startY)
    if (dx > MOVE_CANCEL_PX || dy > MOVE_CANCEL_PX) {
      cancelPress()
      return
    }
    // 微动仍算长按：拦住原生滚动，否则 App WebView 会在 480ms 内把势抢走
    if (e.cancelable) e.preventDefault()
  }

  /** 在节点外抬起时取消长按，避免误开拖 */
  function onPressPointerUp() {
    if (!dragging.value) cancelPress()
  }

  function bindPressListeners() {
    if (pressListenBound || typeof document === 'undefined') return
    pressListenBound = true
    // 非 passive：微动时 preventDefault，避免 App 上 scroll-view 抢走长按
    document.addEventListener('touchmove', onPressTouchMove, { passive: false, capture: true })
    document.addEventListener('mousemove', onPressTouchMove, { passive: true })
    document.addEventListener('touchend', onPressPointerUp)
    document.addEventListener('touchcancel', onPressPointerUp)
    document.addEventListener('mouseup', onPressPointerUp)
  }

  function unbindPressListeners() {
    if (!pressListenBound || typeof document === 'undefined') return
    pressListenBound = false
    document.removeEventListener('touchmove', onPressTouchMove, { capture: true } as EventListenerOptions)
    document.removeEventListener('mousemove', onPressTouchMove)
    document.removeEventListener('touchend', onPressPointerUp)
    document.removeEventListener('touchcancel', onPressPointerUp)
    document.removeEventListener('mouseup', onPressPointerUp)
  }

  /** 长按约 480ms 后才开拖；不要用 @longpress 双入口 */
  function onItemTouchStart(item: DragItem, e: any) {
    if (dragging.value) return
    refreshFixedOffsetY()
    const p = pointFromEvent(e)
    startX = p.x
    startY = p.y
    lastClientX = p.x
    lastClientY = p.y
    pendingItem = item
    pressing.value = true
    pressingId.value = item.id
    bindPressListeners()
    pressTimer = setTimeout(() => {
      if (pendingItem) {
        startDrag(pendingItem, lastClientX, lastClientY)
      }
    }, LONG_PRESS_MS)
  }

  /** @deprecated 保留导出以免旧调用报错；不再直接开拖 */
  function onItemLongPress(_item: DragItem, _e: any) {
    // no-op：拖拽只走 touchstart 计时器，避免「一点就拖」
  }

  /**
   * 仅在已进入拖拽后更新位置。
   * 未拖拽时不要在节点上绑 touchmove（会抢走 scroll-view 滚动）。
   */
  function onItemTouchMove(e: any) {
    if (!dragging.value) return
    e.stopPropagation?.()
    e.preventDefault?.()
    updateDragPosition(e)
  }

  function targetsEqual(a: DropResult, b: DropResult): boolean {
    if (a.zone !== b.zone) return false
    if (a.zone === 'hour' && b.zone === 'hour') return a.hour === b.hour
    if (a.zone === 'day' && b.zone === 'day') return a.date === b.date
    if (a.zone === 'role' && b.zone === 'role') return a.roleId === b.roleId
    return true
  }

  function currentDailyTarget(item: DragItem): DropResult | null {
    if (item.kind !== 'daily') return null
    return item.hour == null ? { zone: 'pending' } : { zone: 'hour', hour: item.hour }
  }

  function finishDrag() {
    clearPressTimer()
    unbindGlobalListeners()

    if (rafId != null) {
      cancelFrame(rafId)
      rafId = null
      processDropCheck(lastClientX, lastClientY)
    }

    // 松手前做一次最终投放检测（避免节流漏掉）
    if (dragging.value) {
      const finalTarget = findDropTarget(lastClientX, lastClientY)
      if (finalTarget !== undefined) {
        dropTarget.value = finalTarget
      }
    }

    hideDragOverlay()

    if (dragging.value) {
      const item = dragging.value
      const target = dropTarget.value

      if (target === undefined) {
        showToast('请拖到目标区域')
      } else {
        const shouldDrop =
          item.kind === 'weekly' ||
          (item.kind === 'daily' &&
            !targetsEqual(target, currentDailyTarget(item)!))
        if (shouldDrop) {
          onDrop(item, target)
          triggerSettle(item.id)
        }
      }
    }

    dragging.value = null
    dropTarget.value = undefined
    cachedViewport = null
    lastDropCheckAt = 0
    scrollAtMeasure = 0
    zonesReady = false
    rowRects.value = []
    setTimeout(() => {
      wasDragging.value = false
    }, 200)
  }

  function onPageTouchMove(e: any, allowScroll = false) {
    if (!dragging.value) {
      onPressTouchMove(e)
      return
    }
    if (!allowScroll) {
      e.stopPropagation?.()
      e.preventDefault?.()
    }
    updateDragPosition(e)
  }

  function onPageTouchEnd() {
    if (dragging.value) finishDrag()
    else cancelPress()
  }

  function onItemTap(action: () => void) {
    if (wasDragging.value) {
      wasDragging.value = false
      return
    }
    action()
  }

  function isDraggingItem(id: string, kind: DragItem['kind'] = 'daily') {
    return dragging.value?.id === id && dragging.value?.kind === kind
  }

  function isPressingItem(id: string) {
    return pressing.value && pressingId.value === id && !dragging.value
  }

  onUnmounted(() => {
    unbindGlobalListeners()
    unbindPressListeners()
    clearPressTimer()
    hideDragOverlay()
    if (remeasureTimer) {
      clearTimeout(remeasureTimer)
      remeasureTimer = null
    }
    if (rafId != null) {
      cancelFrame(rafId)
      rafId = null
    }
    if (settleTimer) {
      clearTimeout(settleTimer)
      settleTimer = null
    }
  })

  return {
    dragging,
    pressing,
    dropTarget,
    measureRows,
    /** 边缘自动滚动后补一次测量；processDropCheck 可能因节流没看到这次滚动 */
    refreshAfterScroll() {
      if (dragging.value) scheduleRemeasure()
    },
    onItemTouchStart,
    onItemLongPress,
    onItemTouchMove,
    onPressMove: onPressTouchMove,
    onPageTouchMove,
    onPageTouchEnd,
    onItemTap,
    isDraggingItem,
    isPressingItem,
    settlingId,
  }
}
