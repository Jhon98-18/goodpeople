<script setup lang="ts">
import { computed } from 'vue'
import {
  formatDate,
  getWeekDates,
  getWeekKey,
  isToday,
  parseDate,
  weekdayLabel,
} from '@/utils/date'

// 裸周历条：暖芥末圆标选中态（对齐 docs/image.png 日期条）
const props = defineProps<{
  selectedDate: string
}>()

const emit = defineEmits<{
  'update:selectedDate': [value: string]
}>()

const weekDates = computed(() => getWeekDates(getWeekKey(parseDate(props.selectedDate))))
</script>

<template>
  <view class="week-cal">
    <view class="week-cal__days">
      <view
        v-for="(date, index) in weekDates"
        :key="formatDate(date)"
        class="week-cal__day"
        :class="{
          'week-cal__day--selected': formatDate(date) === selectedDate,
          'week-cal__day--today': isToday(formatDate(date)),
        }"
        @tap="emit('update:selectedDate', formatDate(date))"
      >
        <text class="week-cal__weekday">{{ weekdayLabel(index) }}</text>
        <view class="week-cal__date-wrap">
          <text class="week-cal__date m3-num">{{ date.getDate() }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.week-cal {
  margin-bottom: var(--md-spacing-lg);
}

.week-cal__days {
  display: flex;
  justify-content: space-between;
  gap: var(--md-spacing-xs);
}

.week-cal__day {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  min-height: 104rpx;
  border-radius: var(--md-shape-md);
}

.week-cal__day:active {
  opacity: 0.75;
}

.week-cal__weekday {
  font-size: var(--md-type-label-small);
  color: var(--md-color-on-surface-variant);
}

.week-cal__date-wrap {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background var(--md-duration-short) var(--md-ease-emphasized);
}

.week-cal__date {
  font-family: var(--md-font-num);
  font-size: var(--md-type-body-medium);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--md-color-on-surface);
}

/* 选中 = 芥末金实心圆；今天未选中 = 细描边圆 */
.week-cal__day--selected .week-cal__date-wrap {
  background: var(--md-color-primary);
}

.week-cal__day--selected .week-cal__date {
  color: var(--md-color-on-primary);
  font-weight: 600;
}

.week-cal__day--today:not(.week-cal__day--selected) .week-cal__date-wrap {
  box-shadow: inset 0 0 0 var(--md-stroke-strong) var(--md-color-primary);
}

.week-cal__day--today:not(.week-cal__day--selected) .week-cal__date {
  color: var(--md-color-primary);
  font-weight: 600;
}

.week-cal__day--today .week-cal__weekday {
  color: var(--md-color-on-surface);
  font-weight: 600;
}
</style>
