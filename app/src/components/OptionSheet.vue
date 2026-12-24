<script setup lang="ts">
import BottomSheet from '@/components/BottomSheet.vue'

defineProps<{
  open: boolean
  title: string
  options: string[]
  dangerIndex?: number
}>()

const emit = defineEmits<{
  close: []
  select: [index: number]
}>()
</script>

<template>
  <BottomSheet :open="open" :title="title" @close="emit('close')">
    <view
      v-for="(option, index) in options"
      :key="`${option}-${index}`"
      class="option"
      :class="{ 'option--danger': dangerIndex === index }"
      @tap="emit('select', index)"
    >
      <text>{{ option }}</text>
    </view>
    <view class="option option--cancel" @tap="emit('close')">
      <text>取消</text>
    </view>
  </BottomSheet>
</template>

<style scoped>
.option {
  min-height: var(--md-touch-min);
  display: flex;
  align-items: center;
  padding: 0 8rpx;
  border-bottom: 1rpx solid var(--border-hairline);
  color: var(--text-primary);
  font-size: var(--md-type-body-large);
}

.option--danger,
.option--danger text {
  color: var(--wc-accent-danger);
  font-weight: 600;
}

.option--cancel {
  justify-content: center;
  border-bottom: 0;
  margin-top: 8rpx;
  color: var(--text-secondary);
}
</style>
