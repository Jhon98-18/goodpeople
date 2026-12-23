<script setup lang="ts">
import { computed, nextTick, ref, watch, getCurrentInstance } from 'vue'
import { toFixedY } from '@/utils/pointer'

/**
 * 共享任务卡（今日待分配/时段、本周要务三处复用）。纯展示组件：
 * 拖拽绑定与拖拽态样式放在外层普通 view（task-drag）上，避免自定义组件事件穿透问题。
 * 布局对齐 Figma：左色条 · 正文 · 右勾选
 */
const props = defineProps<{
  cardId: string
  title: string
  done?: boolean
  /** CSS 色令牌字符串，如 var(--md-role-2)；空则回退主色 */
  roleColor?: string
  roleName?: string
  dayTags?: string[]
  highlightTag?: string
  scheduleLabel?: string
  scheduleOptions?: string[]
  spanLabel?: string
  editing?: boolean
  editTitle?: string
}>()

const emit = defineEmits<{
  (e: 'toggle', pos: { x: number; y: number }): void
  (e: 'titleTap'): void
  (e: 'save', title: string): void
  (e: 'cancelEdit'): void
  (e: 'update:editTitle', value: string): void
  (e: 'schedule', index: number): void
  (e: 'cycleSpan'): void
}>()

const instance = getCurrentInstance()

const roleStyle = computed(() =>
  props.roleColor ? { '--role-color': props.roleColor } : {}
)

const popping = ref(false)
let popTimer: ReturnType<typeof setTimeout> | null = null
const inputFocus = ref(false)

watch(
  () => props.editing,
  (editing) => {
    inputFocus.value = false
    if (!editing) return
    nextTick(() => {
      inputFocus.value = true
    })
  }
)

watch(
  () => props.done,
  (v) => {
    if (!v) return
    popping.value = false
    nextTick(() => {
      popping.value = true
      if (popTimer) clearTimeout(popTimer)
      popTimer = setTimeout(() => {
        popping.value = false
      }, 400)
    })
  }
)

function onCheckTap() {
  uni
    .createSelectorQuery()
    .in(instance?.proxy)
    .select(`#chk-${props.cardId}`)
    .boundingClientRect((res) => {
      const rect = res as UniApp.NodeInfo | null
      const pos =
        rect && rect.left != null && rect.top != null
          ? {
              x: rect.left + (rect.width ?? 0) / 2,
              y: toFixedY(rect.top + (rect.height ?? 0) / 2),
            }
          : { x: 0, y: 0 }
      emit('toggle', pos)
    })
    .exec()
}

function onInput(e: any) {
  emit('update:editTitle', (e?.detail?.value ?? '') as string)
}

function onConfirm(e: any) {
  const value = (e?.detail?.value ?? props.editTitle ?? '') as string
  emit('save', value)
}

function onScheduleChange(e: { detail: { value: number | string } }) {
  const index = Number(e.detail.value) - 1
  if (Number.isInteger(index) && index >= 0 && index < (props.scheduleOptions?.length ?? 0)) {
    emit('schedule', index)
  }
}
</script>

<template>
  <view class="task-card" :class="{ 'task-card--done': done }" :style="roleStyle">
    <view class="task-card__bar" />
    <view class="task-card__main" :class="{ 'task-card__main--edit': editing }">
      <input
        v-if="editing"
        class="task-card__input"
        :value="editTitle"
        :focus="inputFocus"
        :adjust-position="false"
        confirm-type="done"
        @input="onInput"
        @confirm="onConfirm"
        @blur="onConfirm"
      />
      <text v-else class="task-card__title" @tap.stop="emit('titleTap')">{{ title }}</text>
      <view v-if="!editing && (roleName || dayTags?.length || spanLabel || (scheduleLabel && scheduleOptions?.length))" class="task-card__meta">
        <text v-if="roleName" class="task-card__role">{{ roleName }}</text>
        <text
          v-for="tag in dayTags"
          :key="tag"
          class="task-card__tag"
          :class="{ 'task-card__tag--on': highlightTag === tag }"
        >{{ tag }}</text>
        <text v-if="spanLabel" class="task-card__tag" @tap.stop="emit('cycleSpan')">{{ spanLabel }}</text>
        <view v-if="scheduleLabel && scheduleOptions?.length" @touchstart.stop @mousedown.stop>
          <picker mode="selector" :value="0" :range="[`请选择${scheduleLabel.slice(2)}`, ...scheduleOptions]" @change="onScheduleChange">
            <button class="task-card__schedule">{{ scheduleLabel }}</button>
          </picker>
        </view>
      </view>
    </view>
    <view :id="`chk-${cardId}`" class="task-card__check" @tap.stop="onCheckTap">
      <view
        class="task-card__box"
        :class="{ 'task-card__box--done': done, 'task-card__box--pop': popping }"
      />
    </view>
  </view>
</template>

<style scoped>
.task-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12rpx;
  min-height: var(--md-task-card-min);
  padding: 12rpx 16rpx 12rpx 18rpx;
  background: var(--wc-bg-elevated);
  border-radius: 28rpx;
  box-shadow: var(--wc-shadow-card);
  box-sizing: border-box;
  transition:
    opacity var(--md-duration-short) var(--md-ease-emphasized),
    transform var(--md-duration-short) var(--md-ease-emphasized);
}

.task-card__bar {
  width: 6rpx;
  height: 36rpx;
  border-radius: 999rpx;
  background: var(--role-color, var(--md-color-primary));
  flex-shrink: 0;
}

.task-card__main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 8rpx 12rpx;
}

.task-card__main--edit {
  flex-wrap: nowrap;
}

.task-card__title {
  flex: 1;
  min-width: 0;
  font-family: var(--md-font-sans);
  font-size: var(--md-type-body-large);
  font-weight: 400;
  color: var(--md-color-on-surface);
  line-height: 1.35;
  word-break: break-all;
}

.task-card__input {
  flex: 1;
  min-width: 0;
  font-size: var(--md-type-body-large);
  color: var(--md-color-on-surface);
  height: 48rpx;
}

.task-card__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8rpx;
  flex-shrink: 0;
}

.task-card__role,
.task-card__tag {
  font-size: 20rpx;
  color: var(--text-secondary);
  line-height: 1.4;
}

.task-card__tag {
  background: var(--md-color-surface-variant);
  border-radius: 999rpx;
  padding: 0 12rpx;
}

.task-card__tag--on {
  background: var(--md-color-day-selected);
  color: var(--md-color-script);
}

.task-card__schedule {
  margin: 0;
  padding: 0 14rpx;
  min-height: 40rpx;
  height: 40rpx;
  border: 0;
  border-radius: 999rpx;
  color: var(--md-color-on-primary-container);
  background: var(--md-color-primary-container);
  font: inherit;
  font-size: var(--md-type-body-small);
  line-height: 1.2;
  display: flex;
  align-items: center;
}

.task-card__schedule::after {
  border: 0;
}

.task-card__check {
  flex-shrink: 0;
  width: 56rpx;
  height: 56rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.task-card__box {
  width: 40rpx;
  height: 40rpx;
  border: 2rpx solid var(--wc-color-cream-250);
  border-radius: 14rpx;
  background: var(--wc-bg-elevated);
  box-sizing: border-box;
}

.task-card__box--done {
  background: var(--md-color-primary);
  border-color: var(--md-color-primary);
  position: relative;
}

.task-card__box--done::after {
  content: '';
  position: absolute;
  left: 12rpx;
  top: 4rpx;
  width: 10rpx;
  height: 18rpx;
  border: solid var(--wc-text-inverse);
  border-width: 0 3rpx 3rpx 0;
  transform: rotate(45deg);
}

.task-card__box--pop {
  animation: md-pop var(--md-duration-pop) var(--md-ease-emphasized);
}

/* 勿对整卡设 opacity：会透出 SwipeAction 的「删除」字 */
.task-card--done .task-card__title {
  text-decoration: line-through;
  color: var(--md-color-muted);
}

.task-card--done .task-card__bar {
  opacity: 0.45;
}

.task-card--done .task-card__role,
.task-card--done .task-card__tag {
  opacity: 0.7;
}
</style>
