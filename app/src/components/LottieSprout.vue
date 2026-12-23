<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, nextTick, watch } from 'vue'
// #ifdef H5
import type { AnimationItem } from 'lottie-web'
import lottie from 'lottie-web'
import sproutData from '@/static/lottie/sprout-plant.json'
import growingData from '@/static/lottie/growing-plant-alisha.json'
import markData from '@/static/lottie/compass-mark.json'
// #endif

export type LottieAnimName = 'sprout' | 'growing' | 'mark'

const props = withDefaults(
  defineProps<{
    variant?: 'inline' | 'watermark'
    /** sprout=空态幼苗；growing=页头水印生长；mark=周罗盘开场，只播一次 */
    animation?: LottieAnimName
    size?: number
    loop?: boolean
  }>(),
  { variant: 'watermark', animation: 'growing', size: 320, loop: true }
)

const fallbackSrc = computed(() => {
  if (props.animation === 'mark') return '/static/illustrations/compass-mark.svg'
  if (props.animation === 'growing') return '/static/illustrations/sprout.svg'
  return '/static/illustrations/sprout.svg'
})

const host = ref<HTMLElement | null>(null)
const reducedMotion = ref(false)
// #ifdef H5
let anim: AnimationItem | null = null

function animationData(name: LottieAnimName) {
  if (name === 'sprout') return sproutData
  if (name === 'mark') return markData
  return growingData
}

function playLoop() {
  return props.animation === 'mark' ? false : props.loop
}

async function mountAnim() {
  await nextTick()
  const el = host.value
  if (!el || typeof document === 'undefined') return
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    reducedMotion.value = true
    return
  }
  anim?.destroy()
  anim = lottie.loadAnimation({
    container: el,
    renderer: 'svg',
    loop: playLoop(),
    autoplay: true,
    animationData: animationData(props.animation),
  })
}
// #endif

onMounted(() => {
  // #ifdef H5
  mountAnim()
  // #endif
})

watch(
  () => [props.animation, props.loop] as const,
  () => {
    // #ifdef H5
    mountAnim()
    // #endif
  }
)

onBeforeUnmount(() => {
  // #ifdef H5
  anim?.destroy()
  anim = null
  // #endif
})
</script>

<template>
  <!-- #ifdef H5 -->
  <div
    ref="host"
    class="lottie-sprout"
    :class="[`lottie-sprout--${variant}`, `lottie-sprout--${animation}`]"
    :style="{ width: `${size}rpx`, height: `${size}rpx` }"
    aria-hidden="true"
  >
    <img
      v-if="reducedMotion && variant === 'inline'"
      class="lottie-sprout__img"
      :src="fallbackSrc"
      alt=""
    />
  </div>
  <!-- #endif -->
  <!-- #ifndef H5 -->
  <!-- App 无 DOM，lottie-web 不可用：统一静图，水印也画出来（不再只剩空光晕） -->
  <view
    class="lottie-sprout lottie-sprout--fallback-img"
    :class="[`lottie-sprout--${variant}`, `lottie-sprout--${animation}`]"
    :style="{ width: `${size}rpx`, height: `${size}rpx` }"
    aria-hidden="true"
  >
    <image class="lottie-sprout__img" :src="fallbackSrc" mode="aspectFit" />
  </view>
  <!-- #endif -->
</template>

<style scoped>
.lottie-sprout {
  flex-shrink: 0;
  pointer-events: none;
}

.lottie-sprout :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}

.lottie-sprout--watermark {
  position: absolute;
  right: 0;
  top: -16rpx;
  z-index: 0;
  opacity: 0.58;
  filter: saturate(0.82) brightness(1.08)
    drop-shadow(0 0 36rpx rgba(232, 213, 163, 0.28));
  -webkit-mask-image: radial-gradient(ellipse 88% 84% at 62% 48%, #000 35%, transparent 92%);
  mask-image: radial-gradient(ellipse 88% 84% at 62% 48%, #000 35%, transparent 92%);
}

.lottie-sprout--inline,
.lottie-sprout--mark {
  opacity: 1;
  position: relative;
  top: auto;
  right: auto;
  filter: none;
  -webkit-mask-image: none;
  mask-image: none;
}

.lottie-sprout--inline.lottie-sprout--sprout {
  filter: saturate(0.9) brightness(1.05);
}

.lottie-sprout--fallback-img {
  display: flex;
  align-items: center;
  justify-content: center;
}

.lottie-sprout--watermark.lottie-sprout--fallback-img {
  opacity: 0.42;
}

.lottie-sprout__img {
  width: 72%;
  height: 72%;
  opacity: 0.85;
}

.lottie-sprout--watermark .lottie-sprout__img {
  width: 100%;
  height: 100%;
  opacity: 1;
}

.lottie-sprout--mark .lottie-sprout__img {
  width: 100%;
  height: 100%;
  opacity: 1;
}
</style>
