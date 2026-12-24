<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, getCurrentInstance } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import DragOverlayHost from '@/components/DragOverlayHost.vue'
import DragEdgeScrollBridge from '@/components/DragEdgeScrollBridge.vue'
import ToastHost from '@/components/ToastHost.vue'
import CelebrationBurst from '@/components/CelebrationBurst.vue'
import TaskCard from '@/components/TaskCard.vue'
import SwipeAction from '@/components/SwipeAction.vue'
import Icon from '@/components/Icon.vue'
import EmptyState from '@/components/EmptyState.vue'
import RoleAnimalIcon from '@/components/RoleAnimalIcon.vue'
import QuickAddSheet from '@/components/QuickAddSheet.vue'
import OptionSheet from '@/components/OptionSheet.vue'
import WeekNav, { type DayDot } from '@/components/WeekNav.vue'
import { useStore } from '@/composables/useStore'
import { usePageHeight } from '@/composables/usePageHeight'
import { useTaskDrag, type DragItem, type DropResult } from '@/composables/useTaskDrag'
import { showToast } from '@/composables/useToast'
import type { WeeklyTask } from '@/types'
import {
  formatDate,
  getWeekDates,
  getWeekKey,
  parseDate,
  weekdayLabel,
} from '@/utils/date'
import { scrollViewMain, useDragEdgeScroll } from '@/composables/useDragEdgeScroll'

const store = useStore()
const { pageHeight } = usePageHeight()
const weekKey = computed({
  get: () => getWeekKey(parseDate(store.focusDate.value)),
  set: (next: string) => {
    const cur = parseDate(store.focusDate.value)
    const oldMonday = parseDate(getWeekKey(cur))
    const offset = Math.round((cur.getTime() - oldMonday.getTime()) / 86400000)
    const monday = parseDate(next)
    monday.setDate(monday.getDate() + Math.min(6, Math.max(0, offset)))
    store.setFocusDate(formatDate(monday))
  },
})
const newTaskByRole = ref<Record<string, string>>({})
const editingId = ref<string | null>(null)
const editingTitle = ref('')
const swipeOpenId = ref<string | null>(null)
const quickOpen = ref(false)
const scheduleTaskId = ref<string | null>(null)
const heroCompact = ref(false)
const expandedRoles = ref<Record<string, boolean>>({})
const roleIds = computed(() => store.activeRoles.value.map((r) => r.id))

const scrollRef = ref<unknown>(null)
let onEdgeScrolled: (() => void) | null = null
const edgeScroll = useDragEdgeScroll({
  getScrollEl: () => scrollViewMain(scrollRef.value),
  belowSlop: 12,
  onScrolled: () => onEdgeScrolled?.(),
})
const pageProxy = getCurrentInstance()?.proxy

const weekDayTasks = computed(() =>
  getWeekDates(weekKey.value).map((date, index) => {
    const dateStr = formatDate(date)
    const tasks = store.dailyTasksFor(dateStr).slice().sort((a, b) => {
      if (a.hour == null && b.hour == null) return 0
      if (a.hour == null) return -1
      if (b.hour == null) return 1
      return a.hour - b.hour
    })
    return { date, dateStr, index, tasks }
  })
)

const weekProgress = computed(() => store.weekProgress(weekKey.value))

const weekProgressText = computed(() =>
  store.progressHint(weekProgress.value.done, weekProgress.value.total, '先写一件')
)

const focusWeekdayTag = computed(() => {
  const dates = getWeekDates(weekKey.value)
  const idx = dates.findIndex((d) => formatDate(d) === store.focusDate.value)
  return idx >= 0 ? `周${weekdayLabel(idx)}` : ''
})

const quickDates = computed(() =>
  weekDayTasks.value.map((day) => ({
    dateStr: day.dateStr,
    label: `周${weekdayLabel(day.index)}`,
  }))
)

const defaultQuickRoleId = computed(
  () => store.activeRoles.value[0]?.id ?? ''
)

const scheduleDates = computed(() => weekDayTasks.value.map(({ date, index }) =>
  `周${weekdayLabel(index)} · ${date.getMonth() + 1}月${date.getDate()}日`
))
const confirmedDate = ref<{ date: string; key: number } | null>(null)
let confirmationKey = 0
watch(weekKey, () => { confirmedDate.value = null })

const focusDateHint = computed(() => {
  const d = parseDate(store.focusDate.value)
  const wd = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()]
  return `${d.getMonth() + 1}月${d.getDate()}日 · 周${wd}`
})

const dayDots = computed(() => {
  const map: Record<string, DayDot> = {}
  for (const date of getWeekDates(weekKey.value)) {
    const key = formatDate(date)
    const tasks = store.dailyTasksFor(key)
    if (!tasks.length) {
      map[key] = 'none'
      continue
    }
    map[key] = tasks.every((t) => t.done) ? 'done' : 'planned'
  }
  return map
})

const focusAddRoleId = ref<string | null>(null)

function goRoles() {
  uni.switchTab({ url: '/pages/roles/index' })
}

function selectDay(dateStr: string) {
  if (dragging.value) return
  store.setFocusDate(dateStr)
  const date = parseDate(dateStr)
  const wd = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()]
  showToast(`已选中周${wd}，可到「今日」查看当天`)
}

function openSchedule(taskId: string) {
  scheduleTaskId.value = taskId
}

function closeSchedule() {
  scheduleTaskId.value = null
}

function onSchedulePick(index: number) {
  const taskId = scheduleTaskId.value
  scheduleTaskId.value = null
  if (taskId) pickScheduleDate(taskId, index)
}

function isRoleExpanded(roleId: string) {
  if (expandedRoles.value[roleId] !== undefined) return expandedRoles.value[roleId]
  return getTasks(roleId).length > 0
}

function toggleRoleCard(roleId: string) {
  expandedRoles.value = {
    ...expandedRoles.value,
    [roleId]: !isRoleExpanded(roleId),
  }
}

function quickAdd() {
  if (!store.activeRoles.value.length) {
    goRoles()
    return
  }
  quickOpen.value = true
}

function submitQuickAdd(payload: { roleId: string; date: string; title: string }) {
  const weekly = store.addWeeklyTask(payload.roleId, weekKey.value, payload.title)
  if (payload.date) store.addDailyFromWeekly(weekly, payload.date, null)
  store.setFocusDate(payload.date)
  quickOpen.value = false
  showToast('已记下')
}

const {
  dragging,
  pressing,
  dropTarget,
  onItemTouchStart,
  onItemTouchMove,
  onPressMove,
  onPageTouchMove,
  onPageTouchEnd,
  onItemTap,
  isDraggingItem,
  isPressingItem,
  settlingId,
  measureRows,
  refreshAfterScroll,
} = useTaskDrag(handleDrop, {
  zones: 'weekDays',
  weekKey,
  roleIds,
  getScrollTop: () => edgeScroll.readScroll(),
  onDragMove: handleDragMove,
})
onEdgeScrolled = refreshAfterScroll

const dropActiveDate = computed(() =>
  dropTarget.value?.zone === 'day' ? dropTarget.value.date : null
)

function refreshScrollMetrics() {
  nextTick(() => {
    const query = uni.createSelectorQuery()
    if (pageProxy) query.in(pageProxy as any)
    query.select('.page-scroll').boundingClientRect()
    query.exec((res) => {
      const view = res?.[0] as UniApp.NodeInfo | null
      const el = scrollViewMain(scrollRef.value)
      edgeScroll.setMetrics({
        top: view?.top ?? 0,
        bottom: view?.bottom ?? 0,
        scroll: el?.scrollTop,
      })
    })
  })
}

function onScroll(e: { detail: { scrollTop: number } }) {
  edgeScroll.noteScroll(e.detail.scrollTop)
  heroCompact.value = e.detail.scrollTop > 48
  if (dragging.value) refreshAfterScroll()
}

function handleDragMove(_clientX: number, clientY: number): boolean {
  edgeScroll.notePointer(clientY)
  return false
}

onMounted(refreshScrollMetrics)
onShow(refreshScrollMetrics)

watch(dragging, (val) => {
  if (val) {
    refreshScrollMetrics()
    swipeOpenId.value = null
    edgeScroll.start()
    setTimeout(() => {
      if (dragging.value) void measureRows()
    }, 80)
  } else {
    edgeScroll.stop()
  }
}, { flush: 'sync' })

watch(pressing, (val) => {
  if (val) swipeOpenId.value = null
})

function deleteWeekly(taskId: string) {
  const snap = store.captureTasks()
  store.deleteWeeklyTask(taskId)
  showToast('已删除', {
    actionText: '撤销',
    onAction: () => store.restoreTasks(snap),
  })
}

function confirmDate(date: string) {
  confirmedDate.value = { date, key: ++confirmationKey }
}

function scheduleWeekly(taskId: string, date: string) {
  const weekly = store.state.weeklyTasks.find((task) => task.id === taskId)
  const day = weekDayTasks.value.find((entry) => entry.dateStr === date)
  if (!weekly || weekly.weekKey !== weekKey.value || !day) return
  if (day.tasks.some((task) => task.weeklyTaskId === taskId)) {
    showToast('该天已安排过这条要务')
    return
  }
  const daily = store.addDailyFromWeekly(weekly, date, null)
  if (!daily) return
  confirmDate(date)
  showToast(`已安排到周${weekdayLabel(day.index)}`, {
    actionText: '撤销',
    onAction: () => store.deleteDailyTask(daily.id),
  })
}

function pickScheduleDate(taskId: string, index: number) {
  const day = weekDayTasks.value[index]
  if (day) scheduleWeekly(taskId, day.dateStr)
}

function handleDrop(item: DragItem, target: DropResult) {
  if (item.kind === 'weekly') {
    if (target.zone === 'day') {
      scheduleWeekly(item.id, target.date)
    } else if (target.zone === 'role') {
      const weekly = store.state.weeklyTasks.find((t) => t.id === item.id)
      if (!weekly || weekly.roleId === target.roleId) return
      const snap = store.captureTasks()
      store.updateWeeklyTaskRole(item.id, target.roleId)
      const role = store.getRole(target.roleId)
      showToast(`已移至「${role?.name ?? ''}」`, {
        actionText: '撤销',
        onAction: () => store.restoreTasks(snap),
      })
    }
  } else if (item.kind === 'daily') {
    if (target.zone === 'day') {
      const task = store.state.dailyTasks.find((t) => t.id === item.id)
      if (!task || task.date === target.date) return
      const prev = task.date
      if (!store.moveDailyTaskDate(item.id, target.date)) {
        showToast('该天已安排过这条要务')
        return
      }
      const idx = weekDayTasks.value.findIndex((d) => d.dateStr === target.date)
      const tag = idx >= 0 ? `周${weekdayLabel(idx)}` : ''
      confirmDate(target.date)
      showToast(`已改到${tag}`, {
        actionText: '撤销',
        onAction: () => store.moveDailyTaskDate(item.id, prev),
      })
    } else if (target.zone === 'role') {
      const snap = store.captureTasks()
      const result = store.dailyToWeekly(item.id, target.roleId, weekKey.value)
      if (result) {
        const role = store.getRole(target.roleId)
        showToast(`已加入「${role?.name ?? ''}」本周要务`, {
          actionText: '撤销',
          onAction: () => store.restoreTasks(snap),
        })
      }
    }
  }
}

function getTasks(roleId: string) {
  return store.weeklyTasksFor(weekKey.value, roleId)
}

function taskStats(roleId: string) {
  return store.weekProgress(weekKey.value, roleId)
}

function dayTagsFor(taskId: string) {
  return store.weekDayTags(taskId, weekKey.value)
}

function addTask(roleId: string) {
  const title = newTaskByRole.value[roleId]?.trim()
  if (!title) {
    showToast('先写下这一件要务')
    return
  }
  store.addWeeklyTask(roleId, weekKey.value, title)
  newTaskByRole.value[roleId] = ''
  expandedRoles.value = { ...expandedRoles.value, [roleId]: true }
}

function startEdit(task: { id: string; title: string }) {
  editingId.value = task.id
  editingTitle.value = task.title
}

function saveEdit(id: string, title: string) {
  if (editingId.value !== id) return
  store.updateWeeklyTask(id, title)
  editingId.value = null
  editingTitle.value = ''
}

function onComplete(task: WeeklyTask) {
  const snap = store.captureTasks()
  const nowDone = store.toggleWeeklyTask(task.id)
  if (nowDone) {
    showToast('已完成', {
      actionText: '撤销',
      onAction: () => store.restoreTasks(snap),
    })
  }
}

function toWeeklyDrag(task: { id: string; title: string }): DragItem {
  return { kind: 'weekly', id: task.id, title: task.title }
}

function isRoleDropActive(roleId: string) {
  if (!dropTarget.value || dropTarget.value.zone !== 'role') return false
  return dropTarget.value.roleId === roleId
}

function onCaptureMove(e: unknown) {
  onPageTouchMove(e as any, false)
}

function onScrollTouchMove(e: unknown) {
  const ev = e as any
  if (!dragging.value) {
    onPressMove(ev)
    return
  }
  onCaptureMove(ev)
}
</script>

<template>
  <view
    class="page-root"
    :class="{ 'page--dragging': !!dragging, 'page--pressing': pressing }"
    :style="{ height: `${pageHeight}px` }"
  >
    <scroll-view
      ref="scrollRef"
      :scroll-y="!dragging"
      class="page-scroll"
      :scroll-with-animation="false"
      :show-scrollbar="false"
      @scroll="onScroll"
      @touchmove="onScrollTouchMove"
    >
      <view class="scroll-inner wc-page-inset">
        <view class="section__header wc-page-header">
          <view class="section__title-row">
            <view class="section__titles">
              <text class="section__script wc-script">Weekly Focus</text>
              <text class="section__title wc-page-title">本周要务</text>
              <text class="section__hint wc-page-hint">{{ focusDateHint }}</text>
            </view>
            <view class="section__add" @tap="quickAdd">
              <text>＋ 记一件</text>
            </view>
          </view>
          <WeekNav
            class="day-nav"
            mode="days"
            :week-key="weekKey"
            :selected-date="store.focusDate.value"
            :day-dots="dayDots"
            day-slots
            :drop-active-date="dropActiveDate"
            :confirm-flash="confirmedDate"
            @update:week-key="weekKey = $event"
            @select="selectDay"
          />
          <text class="day-nav__hint">点选日期会记到今日，不会离开本周</text>
        </view>

        <view class="hero-card" :class="{ 'hero-card--compact': heroCompact }">
          <view class="hero-card__copy">
            <text class="hero-card__quote">把日子，种成花</text>
            <text class="hero-card__sub">不必匆忙，每一步都算数。</text>
            <view class="hero-card__progress">
              <view class="hero-card__progress-row">
                <text>{{ weekProgress.total ? '本周进度' : '本周还空着' }}</text>
                <text class="hero-card__frac">{{ weekProgressText }}</text>
              </view>
              <view :key="weekKey" class="m3-progress-track">
                <view
                  class="m3-progress-fill"
                  :style="{
                    width: weekProgress.total
                      ? `${(weekProgress.done / weekProgress.total) * 100}%`
                      : '0%',
                  }"
                />
              </view>
            </view>
          </view>
          <image
            class="hero-card__art"
            src="/static/illustrations/figma/cat-daffodil.svg"
            mode="aspectFit"
          />
        </view>

        <view class="section-head">
          <text class="section-head__title wc-section-title">给每个角色，一点时间</text>
          <text class="section-head__script">{{ store.activeRoles.value.length }} roles</text>
        </view>

        <view v-if="!store.activeRoles.value.length" class="empty-card">
          <EmptyState
            title="还没有角色，先去添加一个吧"
            script="Every role starts with you."
          />
          <text class="empty-card__cta m3-btn-filled" @tap="goRoles">去添加角色</text>
        </view>

        <view
          v-for="role in store.activeRoles.value"
          :key="role.id"
          class="role-group"
          :class="{
            'role-group--drop-active': isRoleDropActive(role.id),
            'role-group--compact': !isRoleExpanded(role.id),
          }"
          :style="{
            '--role-color': store.roleColorVar(role.id),
            '--role-wash': store.roleWashVar(role.id),
          }"
        >
          <view :id="`slot-role-${role.id}`" class="role-group__head" @tap="toggleRoleCard(role.id)">
            <view class="role-group__id">
              <view class="role-group__dot" />
              <RoleAnimalIcon
                :animal="role.avatarKey"
                mood="role"
                :size="28"
                variant="badge"
              />
              <text class="role-group__name wc-role-name">{{ role.name }}</text>
            </view>
            <text class="role-group__frac">
              {{ store.progressHint(taskStats(role.id).done, taskStats(role.id).total, '待写') }}
            </text>
          </view>
          <view v-if="isRoleExpanded(role.id) && taskStats(role.id).total" :key="weekKey" class="role-group__bar">
            <view
              class="role-group__bar-fill m3-progress-fill"
              :style="{
                width: `${(taskStats(role.id).done / taskStats(role.id).total) * 100}%`,
              }"
            />
          </view>

          <text
            v-if="isRoleExpanded(role.id) && !getTasks(role.id).length"
            class="role-group__empty-hint"
          >
            先写下这一角最重要的一件事
          </text>

          <SwipeAction
            v-if="isRoleExpanded(role.id)"
            v-for="task in getTasks(role.id)"
            :key="task.id"
            :row-id="task.id"
            v-model:open-id="swipeOpenId"
            :disabled="!!dragging || pressing"
            @delete="deleteWeekly(task.id)"
          >
            <view
              class="task-drag task-drag--flush"
              :class="{
                'task-drag--dragging': isDraggingItem(task.id, 'weekly'),
                'task-drag--pressing': isPressingItem(task.id),
                'task-drag--settle': settlingId === task.id,
              }"
              @touchstart="onItemTouchStart(toWeeklyDrag(task), $event as any)"
              @touchend="onPageTouchEnd"
              @touchcancel="onPageTouchEnd"
              @mousedown="onItemTouchStart(toWeeklyDrag(task), $event as any)"
              @mouseup="onPageTouchEnd"
            >
              <TaskCard
                :card-id="task.id"
                :title="task.title"
                :done="task.done"
                :role-color="store.roleColorVar(task.roleId)"
                :day-tags="dayTagsFor(task.id)"
                :highlight-tag="focusWeekdayTag"
                :schedule-label="!task.done ? '选日期' : undefined"
                :schedule-options="scheduleDates"
                :editing="editingId === task.id"
                :edit-title="editingTitle"
                @update:edit-title="editingTitle = $event"
                @toggle="onItemTap(() => onComplete(task))"
                @schedule-tap="openSchedule(task.id)"
                @title-tap="onItemTap(() => startEdit(task))"
                @save="(title) => saveEdit(task.id, title)"
              />
            </view>
          </SwipeAction>

          <view
            v-if="isRoleExpanded(role.id) || !getTasks(role.id).length"
            class="add-row"
            :class="{ 'add-row--focus': focusAddRoleId === role.id }"
          >
            <input
              v-model="newTaskByRole[role.id]"
              class="add-row__input m3-input"
              placeholder="添加本周要务"
              confirm-type="done"
              @confirm="addTask(role.id)"
            />
            <view class="add-row__btn" @tap="addTask(role.id)">
              <Icon name="plus" :size="28" />
            </view>
          </view>
        </view>

        <view class="fab-wrap">
          <view class="fab" @tap="quickAdd">
            <text class="fab__text">＋ 记一件</text>
          </view>
        </view>
      </view>
    </scroll-view>

    <view
      v-if="dragging"
      class="drag-capture"
      @touchmove.stop="onCaptureMove($event)"
      @touchend.stop="onPageTouchEnd"
      @touchcancel.stop="onPageTouchEnd"
      @mousemove.stop="onCaptureMove($event)"
      @mouseup.stop="onPageTouchEnd"
    />

    <DragEdgeScrollBridge
      :command="edgeScroll.bridgeCommand.value"
      @scrolled="edgeScroll.handleBridgeScroll"
    />
    <DragOverlayHost />
    <ToastHost />
    <CelebrationBurst />
    <QuickAddSheet
      :open="quickOpen"
      :roles="store.activeRoles.value"
      :dates="quickDates"
      :default-role-id="defaultQuickRoleId"
      :default-date="store.focusDate.value"
      @close="quickOpen = false"
      @submit="submitQuickAdd"
    />
    <OptionSheet
      :open="!!scheduleTaskId"
      title="选日期"
      :options="scheduleDates"
      @close="closeSchedule"
      @select="onSchedulePick"
    />
  </view>
</template>

<style scoped>
.section__title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16rpx;
}

.section__titles {
  flex: 1;
  min-width: 0;
}

.day-nav {
  display: block;
  margin-top: 12rpx;
}

.day-nav__hint {
  display: block;
  margin-top: 12rpx;
  font-size: var(--md-type-body-small);
  color: var(--text-secondary);
}

.section__add {
  flex-shrink: 0;
  min-height: var(--md-touch-min);
  padding: 0 24rpx;
  border-radius: 999rpx;
  background: var(--md-color-primary);
  color: var(--md-color-on-primary);
  display: inline-flex;
  align-items: center;
  font-size: var(--md-type-label-large);
  font-weight: 500;
}

.section__add text {
  color: inherit;
  font-size: inherit;
  font-weight: inherit;
}

.section__header + .hero-card {
  margin-top: 32rpx;
}

.hero-card {
  display: flex;
  align-items: center;
  gap: 8rpx;
  min-height: 220rpx;
  padding: 24rpx 20rpx 24rpx 32rpx;
  border-radius: 44rpx;
  background: var(--md-color-secondary-container);
  margin-bottom: 32rpx;
  box-sizing: border-box;
}

.hero-card__copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.hero-card__quote {
  font-family: var(--md-font-display-cn);
  font-size: 46rpx;
  line-height: 1.35;
  color: var(--wc-accent-success-text);
}

.hero-card__sub {
  font-size: var(--md-type-body-small);
  color: var(--md-color-on-secondary-container);
}

.hero-card__progress { padding-top: 8rpx; }

.hero-card__progress-row {
  display: flex;
  justify-content: space-between;
  font-size: var(--md-type-body-small);
  color: var(--md-color-on-secondary-container);
  margin-bottom: 12rpx;
}

.hero-card__frac {
  font-family: var(--md-font-num);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.hero-card__art {
  width: 168rpx;
  height: 172rpx;
  flex-shrink: 0;
}

.hero-card--compact {
  min-height: 0;
  padding: 16rpx 20rpx;
}

.hero-card--compact .hero-card__quote {
  font-size: 32rpx;
}

.hero-card--compact .hero-card__sub,
.hero-card--compact .hero-card__art {
  display: none;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 24rpx;
}

.section-head__title {
  color: var(--md-color-on-surface);
}

.section-head__script {
  font-family: var(--md-font-script);
  font-size: 32rpx;
  color: var(--md-color-muted);
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24rpx;
  margin-bottom: var(--md-spacing-lg);
}

.empty-card__cta {
  min-width: 280rpx;
}

.role-group {
  position: relative;
  margin-bottom: 20rpx;
  padding: 20rpx 22rpx;
  border-radius: 32rpx;
  background: var(--md-color-primary-container);
  transition: background var(--md-duration-short) var(--md-ease-emphasized);
}

.role-group--drop-active {
  background: var(--md-color-drop-tint-strong);
}

.role-group--compact {
  padding: 20rpx 22rpx 20rpx;
  margin-bottom: 16rpx;
  border-radius: 32rpx;
  background: var(--role-wash, var(--md-color-primary-container));
  border: var(--md-stroke-hairline) solid var(--wc-border-hairline);
  box-shadow: none;
}

.role-group--compact .role-group__head {
  margin-bottom: 16rpx;
  min-height: var(--md-touch-min);
}

.role-group--compact .role-group__id {
  gap: 12rpx;
}

.role-group--compact .role-group__frac {
  font-family: var(--md-font-sans);
  font-size: var(--md-type-body-small);
  font-weight: 500;
  color: var(--text-secondary);
}

.role-group--compact .add-row {
  margin-top: 0;
  padding: 4rpx 4rpx 4rpx 20rpx;
  background: var(--wc-bg-elevated);
  border: var(--md-stroke-hairline) solid var(--wc-border-hairline);
  box-shadow: none;
}

.role-group--compact .add-row__input {
  min-height: var(--md-touch-min-sm);
  font-size: var(--md-type-body-medium);
}

.role-group--compact .add-row__btn {
  background: var(--role-color, var(--md-color-primary));
  color: var(--md-color-on-primary);
}

.role-group__dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: var(--role-color, var(--md-color-primary));
  flex-shrink: 0;
}

.role-group__empty-hint {
  display: block;
  margin: 4rpx 0 16rpx;
  font-size: var(--md-type-body-small);
  color: var(--text-secondary);
}

.role-group__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.role-group__id {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.role-group__name {
  color: var(--md-color-on-surface);
}

.role-group__frac {
  font-family: var(--md-font-num);
  font-size: 28rpx;
  font-weight: 600;
  color: var(--md-color-script);
  font-variant-numeric: tabular-nums;
}

.role-group__bar {
  height: 6rpx;
  border-radius: 999rpx;
  background: var(--md-color-drop-tint);
  overflow: hidden;
  margin-bottom: 16rpx;
}

.role-group__bar-fill {
  height: 100%;
  border-radius: 999rpx;
  background: var(--role-color, var(--md-color-script));
}

.role-group .add-row,
.role-group .task-drag {
  position: relative;
  z-index: 1;
}

.add-row--focus .add-row__input {
  border-color: var(--md-color-primary);
}

.fab-wrap {
  display: flex;
  justify-content: center;
  padding: 16rpx 0 48rpx;
}

.fab {
  min-height: var(--md-touch-min);
  background: var(--md-color-primary);
  border-radius: 999rpx;
  padding: 0 32rpx;
  display: inline-flex;
  align-items: center;
}

.fab:active { opacity: 0.88; }

.fab__text {
  font-size: var(--md-type-label-large);
  font-weight: 500;
  color: var(--md-color-on-primary);
}

.page--dragging .task-drag {
  transition: none !important;
}
</style>
