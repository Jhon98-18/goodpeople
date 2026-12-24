<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BottomSheet from '@/components/BottomSheet.vue'
import type { WeeklyTask } from '@/types'

const props = defineProps<{
  open: boolean
  tasks: WeeklyTask[]
  roleName: (roleId: string) => string
}>()

const emit = defineEmits<{
  close: []
  confirm: [ids: string[]]
}>()

const checked = ref<Record<string, boolean>>({})

watch(
  () => [props.open, props.tasks] as const,
  () => {
    const next: Record<string, boolean> = {}
    for (const task of props.tasks) next[task.id] = !task.done
    checked.value = next
  },
  { immediate: true }
)

const selectedIds = computed(() =>
  props.tasks.filter((t) => checked.value[t.id]).map((t) => t.id)
)

function toggle(id: string) {
  checked.value = { ...checked.value, [id]: !checked.value[id] }
}
</script>

<template>
  <BottomSheet :open="open" title="带到下周" @close="emit('close')">
    <text class="carry__hint">默认勾选未完成项。带到下周后，本周记录仍会保留。</text>
    <view v-if="!tasks.length" class="carry__empty">
      <text>本周还没有要务可带</text>
    </view>
    <view
      v-for="task in tasks"
      :key="task.id"
      class="carry__row"
      @tap="toggle(task.id)"
    >
      <view class="carry__box" :class="{ 'carry__box--on': checked[task.id] }" />
      <view class="carry__copy">
        <text class="carry__title">{{ task.title }}</text>
        <text class="carry__meta">{{ roleName(task.roleId) }}{{ task.done ? ' · 已完成' : '' }}</text>
      </view>
    </view>
    <view class="carry__actions">
      <text class="carry__cancel" @tap="emit('close')">取消</text>
      <text class="carry__ok" @tap="emit('confirm', selectedIds)">带到下周</text>
    </view>
  </BottomSheet>
</template>

<style scoped>
.carry__hint,
.carry__empty,
.carry__meta {
  display: block;
  font-size: var(--md-type-label-small);
  color: var(--text-secondary);
  line-height: 1.45;
}

.carry__empty {
  padding: 24rpx 0;
}

.carry__row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 18rpx 0;
  border-bottom: 1rpx solid var(--border-hairline);
}

.carry__box {
  width: 32rpx;
  height: 32rpx;
  border-radius: 10rpx;
  border: 2rpx solid var(--md-color-outline);
  box-sizing: border-box;
}

.carry__box--on {
  background: var(--md-color-primary);
  border-color: var(--md-color-primary);
}

.carry__copy {
  flex: 1;
  min-width: 0;
}

.carry__title {
  display: block;
  font-size: 28rpx;
  color: var(--text-primary);
}

.carry__actions {
  display: flex;
  justify-content: flex-end;
  gap: 24rpx;
  margin-top: 24rpx;
}

.carry__cancel,
.carry__ok {
  padding: 14rpx 28rpx;
  border-radius: 999rpx;
  font-size: var(--md-type-label-large);
  font-weight: 500;
}

.carry__cancel {
  color: var(--text-secondary);
}

.carry__ok {
  background: var(--md-color-primary);
  color: var(--md-color-on-primary);
}
</style>
