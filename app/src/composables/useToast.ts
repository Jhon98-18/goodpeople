import { shallowRef } from 'vue'

/**
 * 全局 Toast（模块级状态，与 useDragOverlay 同模式 —— 状态置于页面响应式之外，
 * 避免 toast 更新触发页面重渲染）。含可选"撤销"动作。
 * 注意：App 端每个页面是独立 webview，ToastHost 需在使用它的页面内各自挂载。
 */
export const toastVisible = shallowRef(false)
export const toastMessage = shallowRef('')
export const toastActionText = shallowRef('')

export interface ToastOptions {
  actionText?: string
  onAction?: () => void
  duration?: number
}

const DEFAULT_DURATION = 3500

let timer: ReturnType<typeof setTimeout> | null = null
let actionCallback: (() => void) | null = null

export function showToast(message: string, opts: ToastOptions = {}) {
  if (timer) clearTimeout(timer)
  toastMessage.value = message
  toastActionText.value = opts.actionText ?? ''
  actionCallback = opts.onAction ?? null
  toastVisible.value = true
  timer = setTimeout(hideToast, opts.duration ?? DEFAULT_DURATION)
}

export function hideToast() {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  toastVisible.value = false
  actionCallback = null
}

/** 点击动作按钮（撤销等）：先收起 toast 再执行回调 */
export function runToastAction() {
  const cb = actionCallback
  hideToast()
  cb?.()
}
