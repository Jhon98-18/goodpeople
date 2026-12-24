<script setup lang="ts">
import { computed } from 'vue'
import Icon from '@/components/Icon.vue'
import {
  formatDate,
  getWeekDates,
  isToday,
  shiftDate,
  shiftWeek,
  weekdayLabel,
} from '@/utils/date'

export type DayDot = 'none' | 'planned' | 'done'

/** 七天日期条。翻周按钮位置/样式与本周页 range-row 对齐 */
const props = withDefaults(
  defineProps<{
    weekKey: string
    selectedDate?: string
    /** compact：仅翻周箭头（本周页自有日期条）；day：今日执行态，收起整周范围 */
    mode?: 'days' | 'arrows' | 'day'
    /** dateStr → 圆点状态 */
    dayDots?: Record<string, DayDot>
    /** 本周页拖拽落点：为每日格子挂 slot-day-{index} */
    daySlots?: boolean
    dropActiveDate?: string | null
    confirmFlash?: { date: string; key: number } | null
  }>(),
  { mode: 'days', dayDots: () => ({}), daySlots: false, dropActiveDate: null, confirmFlash: null }
)

const emit = defineEmits<{
  'update:weekKey': [value: string]
  select: [date: string]
}>()

const weekDates = computed(() => getWeekDates(props.weekKey))
const arrowsOnly = computed(() => props.mode === 'arrows')
const dayMode = computed(() => props.mode === 'day')

const weekRangeText = computed(() => {
  const dates = weekDates.value
  const start = dates[0]
  const end = dates[6]
  if (!start || !end) return ''
  const y = start.getFullYear()
  const sm = start.getMonth() + 1
  const sd = start.getDate()
  const em = end.getMonth() + 1
  const ed = end.getDate()
  if (sm === em) return `${y} 年 ${sm} 月 ${sd} 日 — ${ed} 日`
  return `${y} 年 ${sm} 月 ${sd} 日 — ${em} 月 ${ed} 日`
})

function isSelected(date: Date) {
  const key = formatDate(date)
  if (props.selectedDate) return key === props.selectedDate
  return isToday(key)
}

function dayDot(date: Date): DayDot {
  return props.dayDots[formatDate(date)] ?? 'none'
}

function go(delta: number) {
  if (props.selectedDate) {
    emit('select', shiftDate(props.selectedDate, delta * 7))
    return
  }
  emit('update:weekKey', shiftWeek(props.weekKey, delta))
}

function onDay(date: Date) {
  if (!props.selectedDate) return
  emit('select', formatDate(date))
}
</script>

<template>
  <view class="week-nav" :class="{ 'week-nav--arrows': arrowsOnly, 'week-nav--day': dayMode }">
    <view v-if="!dayMode" class="week-nav__range-row">
      <view class="week-nav__shift" @tap="go(-1)">
        <Icon name="chevron-left" :size="36" />
      </view>
      <text class="week-nav__range">{{ arrowsOnly ? '换一周' : weekRangeText }}</text>
      <view class="week-nav__shift" @tap="go(1)">
        <Icon name="chevron-right" :size="36" />
      </view>
    </view>

    <view v-if="!arrowsOnly" class="week-nav__days">
      <view
        v-for="(date, index) in weekDates"
        :id="daySlots ? `slot-day-${index}` : undefined"
        :key="formatDate(date)"
        class="week-nav__day"
        :class="{
          'week-nav__day--selected': isSelected(date),
          'm3-drop-hover-strong': daySlots && dropActiveDate === formatDate(date),
        }"
        @tap="onDay(date)"
      >
        <text class="week-nav__weekday wc-date-weekday">周{{ weekdayLabel(index) }}</text>
        <text class="week-nav__date wc-date-num">{{ date.getDate() }}</text>
        <view
          class="week-nav__dot"
          :class="{
            'week-nav__dot--planned': dayDot(date) === 'planned',
            'week-nav__dot--done': dayDot(date) === 'done',
          }"
        />
        <view
          v-if="confirmFlash?.date === formatDate(date)"
          :key="confirmFlash.key"
          class="m3-schedule-confirm"
        />
      </view>
    </view>
  </view>
</template>

<style scoped>
.week-nav {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.week-nav--arrows {
  gap: 0;
}

.week-nav__range-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.week-nav__range {
  flex: 1;
  min-width: 0;
  font-family: var(--md-font-num);
  font-size: var(--md-type-body-small);
  color: var(--md-color-on-surface-variant);
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.week-nav__shift {
  width: var(--md-touch-min);
  height: var(--md-touch-min);
  border-radius: 50%;
  background: var(--md-color-secondary-container);
  color: var(--md-color-script);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.week-nav__shift:active {
  opacity: 0.85;
}

.week-nav__days {
  display: flex;
  gap: var(--md-date-chip-gap);
}

/* 今日页 day 模式：只隐藏翻周行，日期格与本周 .date-chip 同一套字阶/格高 */
.week-nav--day {
  gap: 0;
}

.week-nav__day {
  position: relative;
  flex: 1;
  min-width: 0;
  height: var(--md-date-chip-height);
  border-radius: var(--md-date-chip-radius);
  background: var(--md-color-surface-variant);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
  box-sizing: border-box;
}

.week-nav__day--selected {
  background: var(--md-color-day-selected);
}

.week-nav__day--selected .week-nav__weekday {
  color: var(--md-color-script);
}

.week-nav__dot {
  width: 6rpx;
  height: 6rpx;
  border-radius: 50%;
  background: transparent;
}

.week-nav__dot--planned,
.week-nav__dot--done {
  background: var(--md-color-script);
}

.week-nav__dot--done {
  background: var(--md-color-secondary);
}
</style>
