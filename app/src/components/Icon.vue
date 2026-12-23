<!-- 隐喻图标：石头 / 角色 / 时间 / 罗盘 —— 统一 2.5 描边、圆角端点 -->
<script lang="ts">
const ICON_INNER = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  'chevron-down': '<path d="M6 9l6 6 6-6"/>',
  'chevron-left': '<path d="M15 6l-6 6 6 6"/>',
  'chevron-right': '<path d="M9 6l6 6-6 6"/>',
  drag: [
    '<circle cx="9" cy="6" r="1.65" fill="#000" stroke="none"/>',
    '<circle cx="15" cy="6" r="1.65" fill="#000" stroke="none"/>',
    '<circle cx="9" cy="12" r="1.65" fill="#000" stroke="none"/>',
    '<circle cx="15" cy="12" r="1.65" fill="#000" stroke="none"/>',
    '<circle cx="9" cy="18" r="1.65" fill="#000" stroke="none"/>',
    '<circle cx="15" cy="18" r="1.65" fill="#000" stroke="none"/>',
  ].join(''),
  // 铅笔：略圆润
  pencil:
    '<path d="M12.5 6.5l5 5M4.2 19.5l.7-3.8L15 5.6a2 2 0 0 1 2.9 2.9L7.8 18.6 4.2 19.5z"/>',
  // 带到下周：小石 + 右移
  copy:
    '<ellipse cx="8.5" cy="14" rx="4.2" ry="3.2"/>' +
    '<path d="M13 10l5 2-5 2M18 12H11"/>',
  trash:
    '<path d="M4 7h16"/><path d="M9 7V5.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V7"/><path d="M7 7l1 12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2l1-12"/><path d="M10 11v6M14 11v6"/>',
  more:
    '<circle cx="6.5" cy="12" r="1.35" fill="#000" stroke="none"/><circle cx="12" cy="12" r="1.35" fill="#000" stroke="none"/><circle cx="17.5" cy="12" r="1.35" fill="#000" stroke="none"/>',
  // 目标 = 角色长期目标
  target:
    '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.4" fill="#000" stroke="none"/>',
  calendar:
    '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3.5v3.5M16 3.5v3.5M3.5 10h17"/>',
  // —— 隐喻体系 ——
  /** 大石头 */
  stone:
    '<path d="M5 15.5c0-1.2.6-2.8 2-4.2C8.6 9.7 10.2 9 12 9s3.4.7 5 2.3c1.4 1.4 2 3 2 4.2 0 2.2-3.1 3.5-7 3.5s-7-1.3-7-3.5z"/>' +
    '<path d="M7.2 13.2c1.2-.8 2.8-1.2 4.8-1.2"/>',
  /** 角色身份 */
  role:
    '<circle cx="12" cy="8" r="3.2"/>' +
    '<path d="M5.5 19.5c1.2-3.2 3.4-4.8 6.5-4.8s5.3 1.6 6.5 4.8"/>',
  /** 时间块 */
  time:
    '<circle cx="12" cy="12" r="8.5"/>' +
    '<path d="M12 7.5V12l3.2 2"/>',
  /** 空角邀请 */
  corner:
    '<path d="M5 5h6M5 5v6"/>' +
    '<ellipse cx="14.5" cy="15" rx="5" ry="3.8"/>' +
    '<path d="M11 13.5c1-.6 2.2-.9 3.5-.9"/>',
} as const

export type IconName = keyof typeof ICON_INNER

export const ICON_SIZE = {
  sm: 36,
  md: 44,
  lg: 48,
  xl: 64,
  empty: 80,
} as const
</script>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name: IconName
    size?: number
  }>(),
  { size: 44 }
)

const maskStyle = computed(() => {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" ` +
    `stroke="#000" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">` +
    `${ICON_INNER[props.name]}</svg>`
  const uri = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
  return {
    width: `${props.size}rpx`,
    height: `${props.size}rpx`,
    WebkitMaskImage: uri,
    maskImage: uri,
  }
})
</script>

<template>
  <view class="icon" :style="maskStyle" />
</template>

<style scoped>
.icon {
  flex-shrink: 0;
  background-color: currentColor;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}
</style>
