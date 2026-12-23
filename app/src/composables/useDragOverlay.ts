import { shallowRef } from 'vue'

/** 全局拖拽浮层状态 — 与页面解耦，避免 ghost 移动触发整页重渲染 */
export const dragOverlayVisible = shallowRef(false)
export const dragOverlayX = shallowRef(0)
export const dragOverlayY = shallowRef(0)
export const dragOverlayTitle = shallowRef('')
export const dragOverlayWeekly = shallowRef(false)

export function showDragOverlay(title: string, x: number, y: number, weekly = false) {
  dragOverlayTitle.value = title
  dragOverlayX.value = x
  dragOverlayY.value = y
  dragOverlayWeekly.value = weekly
  dragOverlayVisible.value = true
}

export function moveDragOverlay(x: number, y: number) {
  dragOverlayX.value = x
  dragOverlayY.value = y
}

export function hideDragOverlay() {
  dragOverlayVisible.value = false
}
