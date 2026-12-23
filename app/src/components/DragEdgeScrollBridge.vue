<template>
  <!-- #ifdef APP-PLUS -->
  <view
    class="drag-scroll-bridge"
    :prop="command"
    :change:prop="dragEdgeRender.onCommand"
  />
  <!-- #endif -->
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import type { DragScrollCommand } from '@/composables/useDragEdgeScroll'

const DragEdgeScrollBridge = defineComponent({
  name: 'DragEdgeScrollBridge',
  props: {
    command: {
      type: Object as PropType<DragScrollCommand>,
      required: true,
    },
  },
  emits: ['scrolled'],
  methods: {
    onRenderScrolled(scrollTop: number) {
      this.$emit('scrolled', scrollTop)
    },
  },
})

// 仅做纯 TS 类型标注供 vue-tsc 识别模板中的 renderjs 模块，不生成任何运行时属性以免覆盖 initRenderjs 注入的 proxy
export default DragEdgeScrollBridge as typeof DragEdgeScrollBridge & {
  new (): { dragEdgeRender: { onCommand: (...args: unknown[]) => void } }
}
</script>

<!-- #ifdef APP-PLUS -->
<script module="dragEdgeRender" lang="renderjs">
import {
  SCROLL_ARM_PX,
  SCROLL_ZONE_SELECTOR,
  findUniScrollEl,
  revealVelocity,
} from '../utils/dragScrollMath'

const NOTIFY_INTERVAL_MS = 48

function createRuntime() {
  return {
    running: false,
    armed: false,
    originY: null,
    lastClientY: null,
    liveY: null,
    belowSlop: undefined,
    rafId: null,
    lastTs: 0,
    lastNotifyTs: 0,
    lastReportedScroll: -1,
    owner: null,
    bound: false,
    onTouchStart: null,
    onTouchMove: null,
    onTouchEnd: null,
  }
}

export default {
  mounted() {
    this.ensureRt()
    this.bindTouch()
  },
  beforeUnmount() {
    this.stopLoop()
    this.unbindTouch()
  },
  destroyed() {
    this.stopLoop()
    this.unbindTouch()
  },
  methods: {
    ensureRt() {
      if (!this.rt) this.rt = createRuntime()
      return this.rt
    },
    readTouchY(e) {
      const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0])
      return t && typeof t.clientY === 'number' ? t.clientY : null
    },
    bindTouch() {
      const rt = this.ensureRt()
      if (rt.bound || typeof document === 'undefined') return
      rt.bound = true
      rt.onTouchStart = (e) => {
        const y = this.readTouchY(e)
        if (y != null) rt.liveY = y
      }
      rt.onTouchMove = (e) => {
        const y = this.readTouchY(e)
        if (y == null) return
        rt.liveY = y
        if (!rt.running) return
        if (rt.originY == null) rt.originY = y
        rt.lastClientY = y
        if (!rt.armed && Math.abs(y - rt.originY) >= SCROLL_ARM_PX) {
          rt.armed = true
        }
      }
      rt.onTouchEnd = () => {
        rt.liveY = null
        if (rt.running) this.stopLoop()
      }
      document.addEventListener('touchstart', rt.onTouchStart, { passive: true, capture: true })
      document.addEventListener('touchmove', rt.onTouchMove, { passive: true, capture: true })
      document.addEventListener('touchend', rt.onTouchEnd, { passive: true, capture: true })
      document.addEventListener('touchcancel', rt.onTouchEnd, { passive: true, capture: true })
    },
    unbindTouch() {
      const rt = this.ensureRt()
      if (!rt.bound || typeof document === 'undefined') return
      rt.bound = false
      document.removeEventListener('touchstart', rt.onTouchStart, { capture: true })
      document.removeEventListener('touchmove', rt.onTouchMove, { capture: true })
      document.removeEventListener('touchend', rt.onTouchEnd, { capture: true })
      document.removeEventListener('touchcancel', rt.onTouchEnd, { capture: true })
    },
    onCommand(cmd, _oldCmd, ownerInstance) {
      const rt = this.ensureRt()
      if (ownerInstance) rt.owner = ownerInstance
      if (!cmd) return
      rt.belowSlop = cmd.belowSlop
      if (cmd.active) {
        this.startLoop(cmd.originY)
      } else {
        this.stopLoop()
      }
    },
    startLoop(originFromLogic) {
      const rt = this.ensureRt()
      this.bindTouch()
      if (!rt.running) {
        rt.running = true
        rt.armed = false
        rt.lastTs = 0
        rt.lastNotifyTs = 0
        rt.lastReportedScroll = -1
        rt.originY = typeof originFromLogic === 'number' ? originFromLogic : rt.liveY
        rt.lastClientY = rt.liveY != null ? rt.liveY : rt.originY
        if (
          rt.originY != null &&
          rt.lastClientY != null &&
          Math.abs(rt.lastClientY - rt.originY) >= SCROLL_ARM_PX
        ) {
          rt.armed = true
        }
        rt.rafId = requestAnimationFrame((ts) => this.tick(ts))
      } else if (typeof originFromLogic === 'number' && rt.originY == null) {
        rt.originY = originFromLogic
        if (rt.lastClientY == null) rt.lastClientY = originFromLogic
        if (
          rt.lastClientY != null &&
          Math.abs(rt.lastClientY - rt.originY) >= SCROLL_ARM_PX
        ) {
          rt.armed = true
        }
      }
    },
    stopLoop() {
      const rt = this.ensureRt()
      if (rt.rafId != null) {
        cancelAnimationFrame(rt.rafId)
        rt.rafId = null
      }
      const wasRunning = rt.running
      rt.running = false
      rt.armed = false
      rt.originY = null
      rt.lastClientY = null
      rt.lastTs = 0
      if (wasRunning) {
        const el = typeof document !== 'undefined' ? findUniScrollEl(document) : null
        if (el && el.scrollTop !== rt.lastReportedScroll) {
          this.notifyLogic(el.scrollTop)
        }
      }
    },
    notifyLogic(scrollTop) {
      const rt = this.ensureRt()
      rt.lastReportedScroll = scrollTop
      if (rt.owner && typeof rt.owner.callMethod === 'function') {
        rt.owner.callMethod('onRenderScrolled', scrollTop)
      }
    },
    tick(ts) {
      const rt = this.ensureRt()
      if (!rt.running) return
      const now = typeof ts === 'number' ? ts : Date.now()
      const dt = rt.lastTs ? Math.min(0.032, (now - rt.lastTs) / 1000) : 0
      rt.lastTs = now

      if (rt.armed && rt.lastClientY != null && dt > 0 && typeof document !== 'undefined') {
        const el = findUniScrollEl(document)
        if (el) {
          const rect = el.getBoundingClientRect()
          const winH = window.innerHeight || 0
          const portTop = Math.max(rect.top, 0)
          const portBottom = winH > 0 ? Math.min(rect.bottom, winH) : rect.bottom
          if (portBottom > portTop + 1) {
            const zones = []
            el.querySelectorAll(SCROLL_ZONE_SELECTOR).forEach((node) => {
              const r = node.getBoundingClientRect()
              if (r.bottom - r.top >= 1) zones.push({ top: r.top, bottom: r.bottom })
            })
            const speed = revealVelocity(
              rt.lastClientY,
              portTop,
              portBottom,
              zones,
              rt.belowSlop,
              rt.originY != null ? rt.originY : undefined,
            )
            if (speed) {
              const max = Math.max(0, el.scrollHeight - el.clientHeight)
              const next = Math.max(0, Math.min(max, el.scrollTop + speed * dt))
              if (Math.abs(next - el.scrollTop) >= 0.25) {
                el.scrollTop = next
                if (now - rt.lastNotifyTs >= NOTIFY_INTERVAL_MS) {
                  rt.lastNotifyTs = now
                  this.notifyLogic(el.scrollTop)
                }
              }
            }
          }
        }
      }

      rt.rafId = requestAnimationFrame((nextTs) => this.tick(nextTs))
    },
  },
}
</script>
<!-- #endif -->

<style scoped>
.drag-scroll-bridge {
  display: none;
}
</style>
