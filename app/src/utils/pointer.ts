/**
 * H5 顶栏把两套 Y 拆开了：
 * - uni 触摸 clientY、boundingClientRect：已减去 windowTop（内容区原点）
 * - position:fixed、document 上的原生事件：视口原点
 * App 的 webview 在原生顶栏之外，没有 --window-top，偏移为 0。
 */

let offsetY: number | null = null

function readFixedOffsetY(): number {
  if (typeof document === 'undefined') return 0
  const specified = document.documentElement.style.getPropertyValue('--window-top')
  if (!specified.trim()) return 0
  try {
    return Number(uni.getSystemInfoSync().windowTop) || 0
  } catch {
    return 0
  }
}

/** 内容区 Y → position:fixed 的视口 Y */
export function getFixedOffsetY(): number {
  if (offsetY == null) offsetY = readFixedOffsetY()
  return offsetY
}

export function refreshFixedOffsetY(): void {
  offsetY = readFixedOffsetY()
}

export function toFixedY(contentY: number): number {
  return contentY + getFixedOffsetY()
}

/** document 监听拿到的是原生事件，clientY 仍是视口坐标 */
export function isDomPointerEvent(e: any): boolean {
  if (typeof TouchEvent !== 'undefined' && e instanceof TouchEvent) return true
  if (typeof MouseEvent !== 'undefined' && e instanceof MouseEvent) return true
  return false
}
