<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'

/**
 * 左滑露出删除。与长按拖拽并存：
 * - touchstart 只记点，不占势
 * - 明确水平滑动后才跟手；纵向交给滚动/长按
 */
const props = withDefaults(
  defineProps<{
    /** 外部强制收起（长按/拖拽中） */
    disabled?: boolean
    openId?: string | null
    rowId: string
  }>(),
  { disabled: false, openId: null }
)

const emit = defineEmits<{
  (e: 'delete'): void
  (e: 'update:openId', id: string | null): void
}>()

const ACTION_W = 144 // rpx，约 72px
const OPEN_THRESHOLD = 48
const AXIS_RATIO = 1.3
const AXIS_LOCK_PX = 10

const offset = ref(0)
const tracking = ref(false)
const horizontal = ref(false)
let startX = 0
let startY = 0
let startOffset = 0
let axis: 'h' | 'v' | null = null
let actionPx = 72

onMounted(() => {
  const rpx = uni.getSystemInfoSync().windowWidth / 750
  actionPx = Math.round(ACTION_W * rpx)
})

watch(
  () => props.openId,
  (id) => {
    if (id !== props.rowId && offset.value !== 0) {
      offset.value = 0
    }
  }
)

watch(
  () => props.disabled,
  (v) => {
    if (v) {
      tracking.value = false
      horizontal.value = false
      axis = null
      close()
    }
  }
)

function close() {
  offset.value = 0
  if (props.openId === props.rowId) emit('update:openId', null)
}

function onTouchStart(e: any) {
  if (props.disabled) return
  const t = e.touches?.[0]
  if (!t) return
  startX = Number(t.clientX ?? t.pageX ?? 0)
  startY = Number(t.clientY ?? t.pageY ?? 0)
  startOffset = offset.value
  axis = null
  horizontal.value = false
  tracking.value = true
}

function onTouchMove(e: any) {
  if (!tracking.value || props.disabled) return
  const t = e.touches?.[0]
  if (!t) return
  const x = Number(t.clientX ?? t.pageX ?? 0)
  const y = Number(t.clientY ?? t.pageY ?? 0)
  const dx = x - startX
  const dy = y - startY

  if (!axis) {
    if (Math.abs(dx) < AXIS_LOCK_PX && Math.abs(dy) < AXIS_LOCK_PX) return
    // 纵向优先：交给滚动 / 长按，不抢势
    if (Math.abs(dy) >= Math.abs(dx) * 0.9) {
      axis = 'v'
      tracking.value = false
      return
    }
    if (Math.abs(dx) > Math.abs(dy) * AXIS_RATIO) {
      axis = 'h'
      horizontal.value = true
    } else {
      axis = 'v'
      tracking.value = false
      return
    }
  }
  if (axis !== 'h') return

  e.stopPropagation?.()
  e.preventDefault?.()

  let next = startOffset + dx
  if (next > 0) next = 0
  if (next < -actionPx) next = -actionPx
  offset.value = next
}

function onTouchEnd() {
  if (!tracking.value) {
    axis = null
    return
  }
  tracking.value = false
  if (axis === 'h') {
    const open = offset.value < -OPEN_THRESHOLD
    offset.value = open ? -actionPx : 0
    emit('update:openId', open ? props.rowId : null)
  }
  axis = null
  horizontal.value = false
}

function onDeleteTap() {
  emit('delete')
  close()
}

defineExpose({ close, isOpen: () => offset.value < -OPEN_THRESHOLD })
</script>

<template>
  <view class="swipe">
    <view class="swipe__action" @tap.stop="onDeleteTap">
      <text class="swipe__action-text">删除</text>
    </view>
    <view
      class="swipe__content"
      :class="{ 'swipe__content--dragging': horizontal }"
      :style="{ transform: `translateX(${offset}px)` }"
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
      @touchcancel="onTouchEnd"
    >
      <slot />
    </view>
  </view>
</template>

<style scoped>
.swipe {
  position: relative;
  overflow: hidden;
  border-radius: var(--md-shape-md);
  margin-bottom: var(--md-spacing-sm);
}

.swipe__action {
  position: absolute;
  right: 0;
  top: 0;
  bottom: 0;
  width: 144rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--md-color-surface-container-highest);
  border-radius: 0 var(--md-shape-md) var(--md-shape-md) 0;
}

.swipe__action-text {
  color: var(--md-color-on-surface-variant);
  font-size: var(--md-type-label-large);
  font-weight: 500;
}

.swipe__content {
  position: relative;
  z-index: 1;
  /* 不透明底，防止子项半透明时透出删除文案 */
  background: var(--md-color-background, #f7f4ec);
  touch-action: pan-y;
  transition: transform var(--md-duration-medium) var(--md-ease-emphasized);
}

.swipe__content--dragging {
  transition: none;
}
</style>
