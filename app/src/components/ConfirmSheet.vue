<script setup lang="ts">
import BottomSheet from '@/components/BottomSheet.vue'

withDefaults(
  defineProps<{
    open: boolean
    title: string
    content: string
    confirmText?: string
    danger?: boolean
  }>(),
  { confirmText: '确定', danger: false }
)

const emit = defineEmits<{
  close: []
  confirm: []
}>()
</script>

<template>
  <BottomSheet :open="open" :title="title" @close="emit('close')">
    <text class="confirm__body">{{ content }}</text>
    <view class="confirm__actions">
      <text class="confirm__cancel" @tap="emit('close')">取消</text>
      <text
        class="confirm__ok"
        :class="{ 'confirm__ok--danger': danger }"
        @tap="emit('confirm')"
      >{{ confirmText }}</text>
    </view>
  </BottomSheet>
</template>

<style scoped>
.confirm__body {
  display: block;
  margin-bottom: 28rpx;
  font-size: var(--md-type-body-medium);
  line-height: 1.5;
  color: var(--text-secondary);
}

.confirm__actions {
  display: flex;
  justify-content: flex-end;
  gap: 16rpx;
}

.confirm__cancel,
.confirm__ok {
  min-height: var(--md-touch-min);
  min-width: var(--md-touch-min);
  padding: 0 28rpx;
  border-radius: 999rpx;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: var(--md-type-label-large);
  font-weight: 500;
}

.confirm__cancel {
  color: var(--text-secondary);
}

.confirm__ok {
  background: var(--md-color-primary);
  color: var(--md-color-on-primary);
}

.confirm__ok--danger {
  background: var(--wc-accent-danger-soft);
  color: var(--wc-accent-danger-text);
}
</style>
