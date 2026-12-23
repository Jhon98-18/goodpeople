<template>
  <view
    v-if="visible"
    class="ghost"
    :class="weekly ? 'ghost--weekly' : 'ghost--daily'"
    :style="positionStyle"
  >
    <view class="ghost__inner">
      <view class="ghost__icon"><Icon name="drag" :size="40" /></view>
      <text class="ghost__text">{{ title }}</text>
      <text v-if="weekly" class="ghost__tag">本周</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import Icon from '@/components/Icon.vue'

const props = defineProps<{
  visible: boolean
  title: string
  x: number
  y: number
  weekly?: boolean
}>()

const halfW = ref(40)
const halfH = ref(22)

onMounted(() => {
  const rpx = uni.getSystemInfoSync().windowWidth / 750
  halfW.value = Math.round(80 * rpx)
  halfH.value = Math.round(36 * rpx)
})

const positionStyle = computed(() => ({
  transform: `translate3d(${Math.round(props.x - halfW.value)}px, ${Math.round(props.y - halfH.value)}px, 0)`,
}))
</script>

<style scoped>
.ghost {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 99999;
  pointer-events: none;
  will-change: transform;
}

.ghost__inner {
  display: flex;
  align-items: center;
  gap: var(--md-spacing-sm);
  padding: var(--md-spacing-md) var(--md-spacing-xl);
  border-radius: var(--md-shape-lg);
  border: var(--md-stroke-hairline) solid var(--md-color-outline-variant);
  box-shadow: var(--md-shadow-drag);
  transform: scale(1.05) translateY(-8rpx);
  transition: transform var(--md-duration-short) var(--md-ease-emphasized);
}

.ghost--daily .ghost__inner {
  background: var(--md-color-primary-container);
}

.ghost--weekly .ghost__inner {
  background: var(--md-color-secondary-container);
}

.ghost__icon {
  display: flex;
  align-items: center;
  color: var(--md-color-on-primary-container);
}

.ghost--weekly .ghost__icon {
  color: var(--md-color-on-secondary-container);
}

.ghost__text {
  font-size: var(--md-type-body-medium);
  color: var(--md-color-on-primary-container);
  font-weight: 500;
  max-width: 360rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ghost--weekly .ghost__text {
  color: var(--md-color-on-secondary-container);
}

.ghost__tag {
  font-size: var(--md-type-label-small);
  color: var(--md-color-on-secondary-container);
  background: var(--md-color-surface-variant);
  padding: var(--md-spacing-xs) var(--md-spacing-md);
  border-radius: var(--md-chip-radius);
}
</style>
