<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  toastVisible,
  toastMessage,
  toastActionText,
  runToastAction,
} from '@/composables/useToast'

const rendered = ref(false)
const leaving = ref(false)

watch(toastVisible, (v) => {
  if (v) {
    leaving.value = false
    rendered.value = true
  } else if (rendered.value) {
    leaving.value = true
    setTimeout(() => {
      rendered.value = false
      leaving.value = false
    }, 150)
  }
})
</script>

<template>
  <view v-if="rendered" class="toast-host" :class="{ 'toast-host--out': leaving }">
    <view class="toast-host__card">
      <text class="toast-host__msg">{{ toastMessage }}</text>
      <text
        v-if="toastActionText"
        class="toast-host__action"
        @tap="runToastAction"
      >{{ toastActionText }}</text>
    </view>
  </view>
</template>

<style scoped>
.toast-host {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(env(safe-area-inset-bottom) + 168rpx);
  display: flex;
  justify-content: center;
  z-index: 99990;
  pointer-events: none;
}

/* H5 的 tabBar 固定在视口底部，toast 需额外让位；App 端 tabBar 在 webview 之外 */
/* #ifdef H5 */
.toast-host {
  bottom: calc(env(safe-area-inset-bottom) + 220rpx);
}
/* #endif */

.toast-host__card {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: var(--md-spacing-sm);
  max-width: 640rpx;
  padding: var(--md-spacing-sm) var(--md-spacing-md);
  background: var(--md-color-inverse-surface);
  border-radius: var(--md-shape-md);
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.22);
  animation: toast-in var(--md-duration-medium) var(--md-ease-emphasized);
}

.toast-host--out .toast-host__card {
  animation: toast-out var(--md-duration-short) var(--md-ease-emphasized) forwards;
}

.toast-host__msg {
  color: var(--md-color-inverse-on-surface);
  font-size: var(--md-type-body-medium);
  line-height: 1.4;
}

.toast-host__action {
  color: var(--md-color-toast-accent);
  font-size: var(--md-type-label-large);
  font-weight: 600;
  min-height: var(--md-touch-min-sm);
  display: inline-flex;
  align-items: center;
  padding: 0 var(--md-spacing-xs);
  flex-shrink: 0;
}

@keyframes toast-in {
  from {
    transform: translateY(20rpx);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

@keyframes toast-out {
  from {
    transform: translateY(0);
    opacity: 1;
  }
  to {
    transform: translateY(20rpx);
    opacity: 0;
  }
}
</style>
