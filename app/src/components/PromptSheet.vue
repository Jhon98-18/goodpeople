<script setup lang="ts">
import { ref, watch } from 'vue'
import BottomSheet from '@/components/BottomSheet.vue'
import { showToast } from '@/composables/useToast'

const props = defineProps<{
  open: boolean
  title: string
  placeholder: string
}>()

const emit = defineEmits<{
  close: []
  submit: [title: string]
}>()

const text = ref('')

watch(
  () => props.open,
  (open) => {
    if (open) text.value = ''
  }
)

function submit() {
  const value = text.value.trim()
  if (!value) {
    showToast('先写下这一件')
    return
  }
  emit('submit', value)
}
</script>

<template>
  <BottomSheet :open="open" :title="title" @close="emit('close')">
    <input
      v-model="text"
      class="prompt__input m3-input"
      :placeholder="placeholder"
      confirm-type="done"
      @confirm="submit"
    />
    <view class="prompt__actions">
      <text class="prompt__cancel" @tap="emit('close')">取消</text>
      <text class="prompt__ok" @tap="submit">记下</text>
    </view>
  </BottomSheet>
</template>

<style scoped>
.prompt__input {
  margin: 8rpx 0 24rpx;
}

.prompt__actions {
  display: flex;
  justify-content: flex-end;
  gap: 16rpx;
}

.prompt__cancel,
.prompt__ok {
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

.prompt__cancel { color: var(--text-secondary); }

.prompt__ok {
  background: var(--md-color-primary);
  color: var(--md-color-on-primary);
}
</style>
