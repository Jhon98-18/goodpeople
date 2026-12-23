import { shallowRef } from 'vue'

/**
 * 完成任务的"唯一庆祝时刻"：一次性粒子迸发。
 * 模块级状态（同 useDragOverlay 模式）；粒子偏移在触发时一次性算好存入 spec，
 * 避免组件重算导致动画重启。App 端每页独立 webview，CelebrationBurst 逐页挂载。
 */
export interface ParticleSpec {
  dx: number
  dy: number
  color: string
  delay: number
}

export interface BurstSpec {
  id: number
  x: number
  y: number
  particles: ParticleSpec[]
}

const PARTICLE_COUNT = 12
const REMOVE_AFTER = 700

let nextId = 1
export const activeBursts = shallowRef<BurstSpec[]>([])

/** x/y 为视口坐标（勾选框中心），roleColor 传 CSS 变量字符串如 var(--md-role-2) */
export function playBurst(x: number, y: number, roleColor: string) {
  // #ifdef APP-PLUS
  uni.vibrateShort({ type: 'light' }) // 完成庆祝轻触觉（长按拖拽的启动振动在 useTaskDrag，两者独立）
  // #endif
  const particles: ParticleSpec[] = Array.from(
    { length: PARTICLE_COUNT },
    (_, i) => {
      const angle = (Math.PI * 2 * i) / PARTICLE_COUNT + Math.random() * 0.5
      const dist = 26 + Math.random() * 26
      return {
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 14,
        color: i % 2 === 0 ? roleColor : 'var(--md-color-primary)',
        delay: Math.random() * 40,
      }
    }
  )
  const spec: BurstSpec = { id: nextId++, x, y, particles }
  activeBursts.value = [...activeBursts.value, spec]
  setTimeout(() => {
    activeBursts.value = activeBursts.value.filter((b) => b.id !== spec.id)
  }, REMOVE_AFTER)
}
