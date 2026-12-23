/** 列表上下贴边带 */
export const SCROLL_EDGE = 112
/** 半露出的投放区：在可见残片外再扩一圈感应 */
export const SCROLL_REACH = 120
/** 超过这么多像素才算被视口裁切，避开亚像素抖动 */
export const SCROLL_CLIP = 2
/** 贴边最慢 / 最快，按每秒像素走，避免一截一截跳 */
export const SCROLL_MIN_SPEED = 300
export const SCROLL_MAX_SPEED = 1320
/** 起拖后至少移动这么多像素才激活自动滚动 */
export const SCROLL_ARM_PX = 10
/** 日期栏、角色卡、时间行。只认这些投放区，避免误滚到无关节点 */
export const SCROLL_ZONE_SELECTOR = '.date-rail, .role-group, .schedule-row, #slot-pending'

export type Box = { top: number; bottom: number }

export function bandSpeed(distanceToEdge: number, band: number): number {
  if (!(band > 0)) return 0
  const ratio = distanceToEdge <= 0 ? 1 : Math.max(0, 1 - distanceToEdge / band)
  return SCROLL_MIN_SPEED + ratio * (SCROLL_MAX_SPEED - SCROLL_MIN_SPEED)
}

function remnant(zone: Box, portTop: number, portBottom: number): Box | null {
  const top = Math.max(zone.top, portTop)
  const bottom = Math.min(zone.bottom, portBottom)
  if (bottom - top < 1) return null
  return { top, bottom }
}

function clipFlags(zone: Box, portTop: number, portBottom: number) {
  return {
    top: zone.top < portTop - SCROLL_CLIP,
    bottom: zone.bottom > portBottom + SCROLL_CLIP,
  }
}

function nearRemnant(clientY: number, vis: Box, pad: number) {
  return clientY >= vis.top - pad && clientY <= vis.bottom + pad
}

function fullyVisible(zone: Box, portTop: number, portBottom: number) {
  const flags = clipFlags(zone, portTop, portBottom)
  return !flags.top && !flags.bottom
}

/**
 * 内容区坐标里，手指贴近哪一边就返回带符号的速度（上负下正）。
 *
 * - 顶/底贴边带（SCROLL_EDGE）优先：即使压在完整可见的角色卡上，向上拖去寻找屏外日期栏也能顺畅滚动
 * - 方向保护：起拖就在贴边带内但手指正往反方向移出时，不误拉回原边缘
 * - 非贴边区：若手指靠近半露出投放区（±SCROLL_REACH）且未压在完整可见投放区上，滚到露全
 */
export function revealVelocity(
  clientY: number,
  portTop: number,
  portBottom: number,
  zones: Box[],
  belowSlop?: number,
  originY?: number,
): number {
  if (!(portBottom > portTop)) return 0
  if (belowSlop != null && clientY > portBottom + belowSlop) return 0

  if (clientY < portTop + SCROLL_EDGE) {
    const movingDownFromTop =
      originY != null &&
      originY < portTop + SCROLL_EDGE &&
      clientY > originY + 8 &&
      clientY > portTop + SCROLL_EDGE * 0.45
    if (!movingDownFromTop) {
      return -bandSpeed(clientY - portTop, SCROLL_EDGE)
    }
  }

  if (clientY > portBottom - SCROLL_EDGE) {
    const movingUpFromBottom =
      originY != null &&
      originY > portBottom - SCROLL_EDGE &&
      clientY < originY - 8 &&
      clientY < portBottom - SCROLL_EDGE * 0.45
    if (!movingUpFromBottom) {
      return bandSpeed(portBottom - clientY, SCROLL_EDGE)
    }
  }

  const overVisibleZone = zones.some(
    (zone) =>
      fullyVisible(zone, portTop, portBottom) &&
      clientY >= zone.top &&
      clientY <= zone.bottom,
  )
  if (overVisibleZone) return 0

  const partial = zones
    .map((zone) => {
      const flags = clipFlags(zone, portTop, portBottom)
      if (!flags.top && !flags.bottom) return null
      const vis = remnant(zone, portTop, portBottom)
      if (!vis) return null
      if (!nearRemnant(clientY, vis, SCROLL_REACH)) return null
      return { zone, flags, vis }
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => {
      const aIn = clientY >= a.vis.top && clientY <= a.vis.bottom ? 0 : 1
      const bIn = clientY >= b.vis.top && clientY <= b.vis.bottom ? 0 : 1
      if (aIn !== bIn) return aIn - bIn
      const aDist = Math.min(Math.abs(clientY - a.vis.top), Math.abs(clientY - a.vis.bottom))
      const bDist = Math.min(Math.abs(clientY - b.vis.top), Math.abs(clientY - b.vis.bottom))
      return aDist - bDist
    })

  const hit = partial[0]
  if (!hit) return 0
  const goUp =
    hit.flags.top && (!hit.flags.bottom || clientY - portTop <= portBottom - clientY)
  return goUp
    ? -bandSpeed(clientY - portTop, SCROLL_REACH)
    : bandSpeed(portBottom - clientY, SCROLL_REACH)
}

/** 从 uni-app <scroll-view> DOM 树中找到真正承载 scrollTop 的节点（.uni-scroll-view-content 的父层） */
export function findUniScrollEl(root: HTMLElement | Document): HTMLElement | null {
  const scope =
    root instanceof Document
      ? (root.querySelector('.page-scroll') as HTMLElement | null)
      : root
  if (!scope) return null

  const content = scope.querySelector('.uni-scroll-view-content') as HTMLElement | null
  const main = content?.parentElement ?? null
  if (main && main.scrollHeight > main.clientHeight + 1) {
    return main
  }

  const candidates = [
    scope,
    ...Array.from(scope.querySelectorAll('.uni-scroll-view')),
  ] as HTMLElement[]
  let best: HTMLElement | null = null
  let bestOverflow = 0
  for (const node of candidates) {
    const overflow = node.scrollHeight - node.clientHeight
    if (overflow > 1 && overflow > bestOverflow) {
      best = node
      bestOverflow = overflow
    }
  }
  return best
}
