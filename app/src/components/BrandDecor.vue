<!-- 页头品牌线稿：暗纹水印 + 微弱光晕 -->
<script lang="ts">
const DECOR_INNER = {
  compass:
    '<circle cx="60" cy="58" r="28" fill="none"/>' +
    '<circle cx="60" cy="58" r="18" fill="none"/>' +
    '<path d="M60 30v8M60 78v8M32 58h8M80 58h8" fill="none"/>' +
    '<path d="M60 42l6 16-6 4-6-4z" fill="#000" stroke="none"/>' +
    '<path d="M48 72h24M42 82c8 6 28 6 36 0" fill="none"/>' +
    '<path d="M28 88c12-4 52-4 64 0M24 94h72" fill="none"/>',
  meditate:
    '<path d="M60 28c-8 0-14 6-14 14 0 6 4 11 10 13v6c-16 4-26 14-28 28h64c-2-14-12-24-28-28v-6c6-2 10-7 10-13 0-8-6-14-14-14z" fill="none"/>' +
    '<path d="M20 98c8-18 22-28 40-28s32 10 40 28" fill="none"/>' +
    '<path d="M36 70c-10 4-16 14-18 28M84 70c10 4 16 14 18 28" fill="none"/>' +
    '<path d="M48 22c-6-10-2-18 4-20M72 22c6-10 2-18-4-20" fill="none"/>',
  sprout:
    '<path d="M48 96V58" fill="none"/>' +
    '<path d="M48 70c-14-2-24-12-26-24 14 2 24 12 26 24z" fill="none"/>' +
    '<path d="M48 62c12-4 22-14 24-26-12 2-22 12-24 26z" fill="none"/>' +
    '<path d="M28 96h40M22 102h52" fill="none"/>' +
    '<circle cx="78" cy="40" r="3" fill="#000" stroke="none"/>',
} as const

export type DecorName = keyof typeof DECOR_INNER
</script>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name: DecorName
    size?: number
  }>(),
  { size: 210 }
)

const maskStyle = computed(() => {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none" ` +
    `stroke="#000" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">` +
    `${DECOR_INNER[props.name]}</svg>`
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
  <view class="brand-decor" :style="maskStyle" aria-hidden="true" />
</template>

<style scoped>
.brand-decor {
  flex-shrink: 0;
  margin-right: -20rpx;
  margin-top: -12rpx;
  background-color: var(--md-color-primary);
  opacity: 0.14;
  filter: blur(0.6rpx) drop-shadow(0 0 12rpx rgba(232, 213, 163, 0.22));
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  pointer-events: none;
}
</style>
