<script setup lang="ts">
defineProps<{
  open: boolean
  title: string
}>()

const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <view v-if="open" class="sheet">
    <view class="sheet__mask" @tap="emit('close')" />
    <view class="sheet__panel">
      <view class="sheet__handle" />
      <text class="sheet__title wc-sheet-title">{{ title }}</text>
      <slot />
    </view>
  </view>
</template>

<style scoped>
.sheet {
  position: fixed;
  inset: 0;
  z-index: 99980;
}

.sheet__mask {
  position: absolute;
  inset: 0;
  background: var(--wc-overlay-scrim);
}

.sheet__panel {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 16rpx var(--md-page-inset) calc(32rpx + env(safe-area-inset-bottom));
  border-radius: 36rpx 36rpx 0 0;
  background: var(--bg-canvas);
  box-sizing: border-box;
}

.sheet__handle {
  width: 72rpx;
  height: 8rpx;
  margin: 8rpx auto 20rpx;
  border-radius: 999rpx;
  background: var(--border-hairline);
}

</style>
