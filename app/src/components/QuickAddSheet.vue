<script setup lang="ts">
import { ref, watch } from 'vue'
import BottomSheet from '@/components/BottomSheet.vue'
import { showToast } from '@/composables/useToast'
import type { Role } from '@/types'

const props = defineProps<{
  open: boolean
  roles: Role[]
  dates: { dateStr: string; label: string }[]
  defaultRoleId: string
  defaultDate: string
}>()

const emit = defineEmits<{
  close: []
  submit: [payload: { roleId: string; date: string; title: string }]
}>()

const roleId = ref(props.defaultRoleId)
const date = ref(props.defaultDate)
const title = ref('')

watch(
  () => props.open,
  (open) => {
    if (!open) return
    roleId.value = props.defaultRoleId
    date.value = props.defaultDate
    title.value = ''
  }
)

function submit() {
  const text = title.value.trim()
  if (!text) {
    showToast('先写下这一件要务')
    return
  }
  if (!roleId.value) {
    showToast('先选一个角色')
    return
  }
  emit('submit', { roleId: roleId.value, date: date.value, title: text })
}
</script>

<template>
  <BottomSheet :open="open" title="记一件" @close="emit('close')">
    <text class="quick__label">角色</text>
    <view class="quick__chips">
      <text
        v-for="role in roles"
        :key="role.id"
        class="quick__chip"
        :class="{ 'quick__chip--on': roleId === role.id }"
        @tap="roleId = role.id"
      >{{ role.name }}</text>
    </view>
    <text class="quick__label">日期</text>
    <view class="quick__chips">
      <text
        v-for="day in dates"
        :key="day.dateStr"
        class="quick__chip"
        :class="{ 'quick__chip--on': date === day.dateStr }"
        @tap="date = day.dateStr"
      >{{ day.label }}</text>
    </view>
    <input
      v-model="title"
      class="quick__input"
      placeholder="写下这一件要务"
      confirm-type="done"
      @confirm="submit"
    />
    <view class="quick__actions">
      <text class="quick__cancel" @tap="emit('close')">取消</text>
      <text class="quick__ok" @tap="submit">记下</text>
    </view>
  </BottomSheet>
</template>

<style scoped>
.quick__label {
  display: block;
  margin: 8rpx 0 12rpx;
  font-size: var(--md-type-label-small);
  color: var(--text-secondary);
}

.quick__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 16rpx;
}

.quick__chip {
  min-height: var(--md-touch-min-sm);
  padding: 0 24rpx;
  border-radius: 999rpx;
  background: var(--md-color-surface-variant);
  color: var(--text-secondary);
  font-size: var(--md-type-body-small);
  display: inline-flex;
  align-items: center;
}

.quick__chip--on {
  background: var(--md-color-day-selected);
  color: var(--md-color-script);
}

.quick__input {
  width: 100%;
  min-height: 80rpx;
  margin: 8rpx 0 20rpx;
  padding: 0 24rpx;
  box-sizing: border-box;
  border-radius: 24rpx;
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: 28rpx;
}

.quick__actions {
  display: flex;
  justify-content: flex-end;
  gap: 24rpx;
}

.quick__cancel,
.quick__ok {
  min-height: var(--md-touch-min);
  min-width: var(--md-touch-min);
  padding: 0 28rpx;
  border-radius: 999rpx;
  font-size: var(--md-type-label-large);
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.quick__cancel { color: var(--text-secondary); }

.quick__ok {
  background: var(--md-color-primary);
  color: var(--md-color-on-primary);
}
</style>
