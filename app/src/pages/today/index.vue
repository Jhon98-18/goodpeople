<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch, getCurrentInstance } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import DragOverlayHost from '@/components/DragOverlayHost.vue'
import DragEdgeScrollBridge from '@/components/DragEdgeScrollBridge.vue'
import ToastHost from '@/components/ToastHost.vue'
import CelebrationBurst from '@/components/CelebrationBurst.vue'
import TaskCard from '@/components/TaskCard.vue'
import SwipeAction from '@/components/SwipeAction.vue'
import Icon from '@/components/Icon.vue'
import EmptyState from '@/components/EmptyState.vue'
import WeekNav, { type DayDot } from '@/components/WeekNav.vue'
import OptionSheet from '@/components/OptionSheet.vue'
import PromptSheet from '@/components/PromptSheet.vue'
import { useStore } from '@/composables/useStore'
import { useTaskDrag, type DragItem, type DropResult } from '@/composables/useTaskDrag'
import { showToast } from '@/composables/useToast'
import { playBurst } from '@/composables/useCelebration'
import type { DailyTask } from '@/types'
import { formatDate, getWeekDates, getWeekKey, isToday, pad, parseDate } from '@/utils/date'
import { usePageHeight } from '@/composables/usePageHeight'
import { formatHour, getScheduleHours } from '@/utils/timeSlots'
import { scrollViewMain, useDragEdgeScroll } from '@/composables/useDragEdgeScroll'
import {
  exactAlarmDenied,
  notifyDenied,
  openExactAlarmSettings,
  openNotificationSettings,
  refreshNotifyPermission,
  syncTaskReminders,
} from '@/services/taskReminders'

const { pageHeight, remeasurePageHeight } = usePageHeight()
const store = useStore()
const selectedDate = computed({
  get: () => store.focusDate.value,
  set: (date: string) => store.setFocusDate(date),
})
const scheduleHours = getScheduleHours()
const scheduleTimes = scheduleHours.map(formatHour)
const confirmedSlot = ref<{ id: string; key: number } | null>(null)
const scrollTarget = ref('')
let confirmationKey = 0
watch(selectedDate, () => {
  confirmedSlot.value = null
  scrollTarget.value = ''
  nextTick(() => scrollToNow())
})
const currentHour = ref(new Date().getHours())
const currentMinute = ref(new Date().getMinutes())

const addingHour = ref<number | null>(null)
const newTaskTitle = ref('')
const newPendingTitle = ref('')
const editingId = ref<string | null>(null)
const editingTitle = ref('')
const swipeOpenId = ref<string | null>(null)
const promptOpen = ref(false)
const pendingPickHour = ref<number | null>(null)
const scheduleTaskId = ref<string | null>(null)
/** 拖拽贴边滚动直接改 DOM，不绑 scroll-top，避免整页重绘和松手回弹 */
const scrollRef = ref<unknown>(null)
let onEdgeScrolled: (() => void) | null = null
const edgeScroll = useDragEdgeScroll({
  getScrollEl: () => scrollViewMain(scrollRef.value),
  onScrolled: () => onEdgeScrolled?.(),
})
let nowTimer: ReturnType<typeof setInterval> | null = null

function refreshNow() {
  const now = new Date()
  currentHour.value = now.getHours()
  currentMinute.value = now.getMinutes()
}

function scrollToNow() {
  if (!isToday(selectedDate.value)) return
  const hour = currentHour.value
  const target = scheduleHours.includes(hour)
    ? hour
    : (scheduleHours.find((item) => item >= hour) ?? scheduleHours[scheduleHours.length - 1])
  if (target == null) return
  scrollTarget.value = ''
  nextTick(() => {
    scrollTarget.value = `slot-${target}`
  })
}

function onPageShow() {
  refreshScrollMetrics()
  refreshNotifyPermission()
  syncTaskReminders(store.state.dailyTasks, (id) => (id ? store.getRole(id)?.name : '') ?? '')
  scrollToNow()
}

onMounted(() => {
  refreshScrollMetrics()
  nowTimer = setInterval(refreshNow, 60_000)
})
onShow(onPageShow)

const pageProxy = getCurrentInstance()?.proxy

function refreshScrollMetrics() {
  refreshNow()
  remeasurePageHeight()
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
  if (dragging.value) refreshAfterScroll()
}

function handleDragMove(_clientX: number, clientY: number): boolean {
  edgeScroll.notePointer(clientY)
  return false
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
  refreshAfterScroll,
} = useTaskDrag(handleDrop, {
  zones: 'schedule',
  onDragMove: handleDragMove,
  getScrollTop: () => edgeScroll.readScroll(),
})
onEdgeScrolled = refreshAfterScroll

function handleDrop(item: DragItem, target: DropResult) {
  if (item.kind !== 'daily' || (target.zone !== 'hour' && target.zone !== 'pending')) return
  scheduleDaily(item.id, target.zone === 'hour' ? target.hour : null)
}

function scheduleDaily(taskId: string, hour: number | null, reveal = false) {
  const task = store.state.dailyTasks.find((entry) => entry.id === taskId)
  if (!task || task.date !== selectedDate.value) return
  const prevHour = task.hour
  if (prevHour === hour) return
  store.moveDailyTaskHour(taskId, hour)
  const id = hour == null ? 'slot-pending' : `slot-${hour}`
  confirmedSlot.value = { id, key: ++confirmationKey }
  if (reveal) {
    const confirmation = confirmedSlot.value
    scrollTarget.value = ''
    nextTick(() => {
      if (confirmedSlot.value === confirmation) scrollTarget.value = id
    })
  }
  showToast(hour == null ? '已移回待分配' : `已安排到 ${formatHour(hour)}`, {
    actionText: '撤销',
    onAction: () => store.moveDailyTaskHour(taskId, prevHour),
  })
}

function pickScheduleTime(taskId: string, index: number) {
  const hour = scheduleHours[index]
  if (hour !== undefined) scheduleDaily(taskId, hour, true)
}

watch(
  dragging,
  (val) => {
    if (val) {
      refreshScrollMetrics()
      swipeOpenId.value = null
      edgeScroll.start()
    } else {
      edgeScroll.stop()
    }
  },
  { flush: 'sync' }
)

watch(pressing, (val) => {
  if (val) swipeOpenId.value = null
})

function deleteDaily(taskId: string) {
  const snap = store.captureTasks()
  store.deleteDailyTask(taskId)
  showToast('已删除', {
    actionText: '撤销',
    onAction: () => store.restoreTasks(snap),
  })
}

onUnmounted(() => {
  if (nowTimer) {
    clearInterval(nowTimer)
    nowTimer = null
  }
})

const selectedWeekKey = computed(() => getWeekKey(parseDate(selectedDate.value)))

const nowLabel = computed(
  () => `${pad(currentHour.value)}:${pad(currentMinute.value)}`
)

const pendingTasks = computed(() =>
  store.dailyTasksUnscheduled(selectedDate.value)
)

const pendingCount = computed(() => pendingTasks.value.length)

const dayTasks = computed(() => store.dailyTasksFor(selectedDate.value))
const dayProgress = computed(() => store.dayProgress(selectedDate.value))
const dayDone = computed(() => dayProgress.value.done)
const dayTotal = computed(() => dayProgress.value.total)

const focusDateHint = computed(() => {
  const d = parseDate(selectedDate.value)
  const wd = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()]
  return `${d.getMonth() + 1}月${d.getDate()}日 · 周${wd}`
})

function goWeek() {
  uni.switchTab({ url: '/pages/week/index' })
}

function spanLabel(task: DailyTask) {
  const span = task.span > 1 ? task.span : 1
  return span > 1 ? `${span} 小时` : '1 小时'
}

function cycleSpan(task: DailyTask) {
  const next = (task.span || 1) >= 3 ? 1 : (task.span || 1) + 1
  store.setDailyTaskSpan(task.id, next)
}

function coveringTask(hour: number) {
  return store.dailyTaskCoveringHour(selectedDate.value, hour)
}

function scheduleFirstPending(hour: number) {
  const pending = pendingTasks.value
  if (!pending.length) {
    startAdd(hour)
    return
  }
  if (pending.length === 1) {
    scheduleDaily(pending[0].id, hour, true)
    return
  }
  pendingPickHour.value = hour
}

function closePendingPick() {
  pendingPickHour.value = null
}

function onPendingPick(index: number) {
  const hour = pendingPickHour.value
  const task = pendingTasks.value[index]
  pendingPickHour.value = null
  if (hour != null && task) scheduleDaily(task.id, hour, true)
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
  if (taskId) pickScheduleTime(taskId, index)
}

const dayDots = computed(() => {
  const map: Record<string, DayDot> = {}
  for (const date of getWeekDates(selectedWeekKey.value)) {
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

function promptQuickAdd() {
  promptOpen.value = true
}

function submitQuickAdd(title: string) {
  store.addDailyTask(selectedDate.value, title, null, null, null)
  promptOpen.value = false
  showToast('已记下')
}

function emptySlotHint(hour: number) {
  if (hour === 8) return '慢慢开始'
  if (hour === 12) return '午间休息，好好吃饭'
  if (hour === 18) return '晚上留一点空白'
  return ''
}

function isPastHour(hour: number) {
  return isToday(selectedDate.value) && hour < currentHour.value
}

function tasksAtHour(hour: number) {
  return store.dailyTasksForHour(selectedDate.value, hour)
}

function isNowHour(hour: number) {
  return isToday(selectedDate.value) && hour === currentHour.value
}

function onComplete(task: DailyTask, pos: { x: number; y: number }) {
  const nowDone = store.toggleDailyTask(task.id)
  if (nowDone) {
    const allDoneToday = isToday(selectedDate.value) && dayDone.value === dayTotal.value
    if (allDoneToday && !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)) {
      playBurst(pos.x, pos.y, store.roleColorVar(task.roleId))
    }
    showToast(allDoneToday ? '今天的要务都完成了' : '已完成', {
      actionText: '撤销',
      onAction: () => store.toggleDailyTask(task.id),
    })
  }
}

function startAdd(hour: number) {
  addingHour.value = hour
  newTaskTitle.value = ''
}

function cancelAdd() {
  addingHour.value = null
  newTaskTitle.value = ''
}

function submitAdd() {
  const title = newTaskTitle.value.trim()
  if (addingHour.value == null) return
  if (!title) {
    showToast('先写下这一件')
    return
  }
  store.addDailyTask(selectedDate.value, title, null, null, addingHour.value)
  cancelAdd()
}

function addPendingTask() {
  const title = newPendingTitle.value.trim()
  if (!title) {
    showToast('先写下今天要做的事')
    return
  }
  store.addDailyTask(selectedDate.value, title, null, null, null)
  newPendingTitle.value = ''
}

function startEdit(task: DailyTask) {
  editingId.value = task.id
  editingTitle.value = task.title
}

function saveEdit(id: string, title: string) {
  if (editingId.value !== id) return
  store.updateDailyTask(id, title)
  editingId.value = null
  editingTitle.value = ''
}

function roleName(roleId: string | null) {
  if (!roleId) return ''
  return store.getRole(roleId)?.name ?? ''
}

/** 该时段主导角色色（首条任务） */
function hourRoleTone(hour: number) {
  const first = tasksAtHour(hour)[0]
  return first ? store.roleColorVar(first.roleId) : ''
}

function toDailyDrag(task: DailyTask): DragItem {
  return { kind: 'daily', id: task.id, title: task.title, hour: task.hour }
}

const activeDropHour = computed(() =>
  dropTarget.value?.zone === 'hour' ? dropTarget.value.hour : null
)
const activeDropPending = computed(() => dropTarget.value?.zone === 'pending')

function isDropTarget(hour: number | null) {
  if (!dragging.value || dropTarget.value === undefined) return false
  if (hour === null) return activeDropPending.value
  return activeDropHour.value === hour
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
      class="page-scroll"
      :scroll-y="!dragging"
      :scroll-with-animation="false"
      :scroll-into-view="scrollTarget"
      :show-scrollbar="false"
      @scroll="onScroll"
      @touchmove="onScrollTouchMove"
    >
    <view class="scroll-inner wc-page-inset" :style="{ minHeight: `${pageHeight}px` }">
    <view class="section__header wc-page-header">
      <view v-if="notifyDenied" class="notice-banner" @tap="openNotificationSettings">
        <text class="notice-banner__text">系统通知已关闭，到点提醒不会响</text>
        <text class="notice-banner__action">去开启</text>
      </view>
      <view
        v-else-if="exactAlarmDenied"
        class="notice-banner"
        @tap="openExactAlarmSettings"
      >
        <text class="notice-banner__text">未授权精确闹钟，到点可能延迟</text>
        <text class="notice-banner__action">去开启</text>
      </view>
      <view class="section__title-row">
        <view class="section__titles">
          <text class="section__script wc-script">A little, every day</text>
          <text class="section__title wc-page-title">今日要务</text>
          <text class="section__hint wc-page-hint">{{ focusDateHint }}</text>
        </view>
        <text class="section__back" @tap="goWeek">回到本周</text>
      </view>
      <WeekNav
        class="day-nav"
        mode="day"
        :week-key="selectedWeekKey"
        :selected-date="selectedDate"
        :day-dots="dayDots"
        @select="selectedDate = $event"
      />
      <view class="day-progress-row">
        <text class="day-progress-row__frac">
          {{ dayTotal ? `${dayDone} / ${dayTotal} 件已完成` : '今天还没有要务，先记一件' }}
        </text>
        <view class="day-progress-row__fab" @tap="promptQuickAdd">
          <text>＋ 记一件</text>
        </view>
      </view>
      <view v-if="dayTotal" :key="selectedDate" class="day-growth">
        <view class="day-growth__track m3-progress-track">
          <view
            class="m3-progress-fill"
            :style="{ width: `${Math.round((dayDone / dayTotal) * 100)}%` }"
          />
        </view>
      </view>
    </view>

    <view class="section">
      <!-- 今日待分配 · 收集箱 -->
      <view
        id="slot-pending"
        class="pending"
        :class="{ 'm3-drop-hover': isDropTarget(null) }"
      >
        <view v-if="confirmedSlot?.id === 'slot-pending'" :key="confirmedSlot.key" class="m3-schedule-confirm" />
        <view class="pending__head">
          <text class="pending__title m3-card-title">待排期 · 收集箱</text>
          <text v-if="pendingCount" class="m3-count-pill">{{ pendingCount }}</text>
        </view>
        <EmptyState
          v-if="!pendingTasks.length"
          variant="inbox"
          art="/static/illustrations/figma/today-empty-cat.png"
          title="这一角还空着"
          hint="先把今天要做的事放进来吧"
        />
        <view v-if="!pendingTasks.length" class="pending__cta" @tap="promptQuickAdd">
          <text>先记一件</text>
        </view>

        <SwipeAction
          v-for="task in pendingTasks"
          :key="task.id"
          :row-id="task.id"
          v-model:open-id="swipeOpenId"
          :disabled="!!dragging || pressing"
          @delete="deleteDaily(task.id)"
        >
          <view
            class="task-drag task-drag--flush"
            :class="{
              'task-drag--dragging': isDraggingItem(task.id, 'daily'),
              'task-drag--pressing': isPressingItem(task.id),
              'task-drag--settle': settlingId === task.id,
            }"
            @touchstart="onItemTouchStart(toDailyDrag(task), $event as any)"
            @touchend="onPageTouchEnd"
            @touchcancel="onPageTouchEnd"
            @mousedown="onItemTouchStart(toDailyDrag(task), $event as any)"
            @mouseup="onPageTouchEnd"
          >
            <TaskCard
              :card-id="task.id"
              :title="task.title"
              :done="task.done"
              :role-color="store.roleColorVar(task.roleId)"
              :role-name="roleName(task.roleId)"
              :schedule-label="!task.done ? '安排时间' : undefined"
              :schedule-options="scheduleTimes"
              :editing="editingId === task.id"
              :edit-title="editingTitle"
              @update:edit-title="editingTitle = $event"
              @toggle="(pos) => onItemTap(() => onComplete(task, pos))"
              @schedule-tap="openSchedule(task.id)"
              @title-tap="onItemTap(() => startEdit(task))"
              @save="(title) => saveEdit(task.id, title)"
            />
          </view>
        </SwipeAction>

        <view class="add-row">
          <input
            v-model="newPendingTitle"
            class="add-row__input m3-input"
            placeholder="添加今日事项"
            confirm-type="done"
            @confirm="addPendingTask"
          />
          <view class="add-row__btn" @tap="addPendingTask">
            <Icon name="plus" :size="28" />
          </view>
        </view>
      </view>

      <view class="schedule-label">
        <text class="schedule-label__title wc-section-title">今日的时间，慢慢用</text>
        <text class="schedule-label__script">pace yourself</text>
      </view>

      <view class="schedule-table">
        <view
          v-for="hour in scheduleHours"
          :id="'slot-' + hour"
          :key="hour"
          class="schedule-row"
          :class="{
            'schedule-row--active': addingHour === hour,
            'schedule-row--drop': isDropTarget(hour),
            'schedule-row--toned': !!hourRoleTone(hour),
            'schedule-row--past': isPastHour(hour),
          }"
          :style="hourRoleTone(hour) ? { '--slot-role': hourRoleTone(hour) } : undefined"
        >
          <view v-if="confirmedSlot?.id === `slot-${hour}`" :key="confirmedSlot.key" class="m3-schedule-confirm" />
          <text class="schedule-row__hour">{{ formatHour(hour) }}</text>
          <view class="schedule-row__body">
            <view v-if="hourRoleTone(hour)" class="schedule-row__role-rail" />
            <view v-if="coveringTask(hour)" class="slot-span">
              <text class="slot-span__text">延续 · {{ coveringTask(hour)?.title }}</text>
            </view>
            <SwipeAction
              v-else
              v-for="task in tasksAtHour(hour)"
              :key="task.id"
              :row-id="task.id"
              v-model:open-id="swipeOpenId"
              :disabled="!!dragging || pressing"
              @delete="deleteDaily(task.id)"
            >
              <view
                class="task-drag task-drag--schedule task-drag--flush"
                :class="{
                  'task-drag--dragging': isDraggingItem(task.id, 'daily'),
                  'task-drag--pressing': isPressingItem(task.id),
                  'task-drag--settle': settlingId === task.id,
                }"
                @touchstart="onItemTouchStart(toDailyDrag(task), $event as any)"
                @touchend="onPageTouchEnd"
                @touchcancel="onPageTouchEnd"
                @mousedown="onItemTouchStart(toDailyDrag(task), $event as any)"
                @mouseup="onPageTouchEnd"
              >
                <TaskCard
                  :card-id="task.id"
                  :title="task.title"
                  :done="task.done"
                  :role-color="store.roleColorVar(task.roleId)"
                  :role-name="roleName(task.roleId)"
                  :span-label="spanLabel(task)"
                  :editing="editingId === task.id"
                  :edit-title="editingTitle"
                  @update:edit-title="editingTitle = $event"
                  @toggle="(pos) => onItemTap(() => onComplete(task, pos))"
                  @cycle-span="cycleSpan(task)"
                  @title-tap="onItemTap(() => startEdit(task))"
                  @save="(title) => saveEdit(task.id, title)"
                />
              </view>
            </SwipeAction>

            <view v-if="addingHour === hour" class="add-inline">
              <input
                v-model="newTaskTitle"
                class="add-inline__input m3-input"
                placeholder="输入约会或任务"
                :adjust-position="false"
                confirm-type="done"
                @confirm="submitAdd"
              />
              <view class="add-inline__ok m3-btn-filled" @tap="submitAdd">确定</view>
              <view class="add-inline__cancel m3-btn-outline" @tap="cancelAdd">取消</view>
            </view>

            <view
              v-else-if="!coveringTask(hour) && !tasksAtHour(hour).length"
              class="slot-empty"
              @tap="scheduleFirstPending(hour)"
            >
              <text v-if="emptySlotHint(hour)" class="slot-empty__text">{{ emptySlotHint(hour) }}</text>
              <text class="slot-empty__plus">安排任务</text>
            </view>
            <view
              v-else-if="!coveringTask(hour)"
              class="schedule-row__more"
              @tap="startAdd(hour)"
            >
              <text class="schedule-row__more-text">再加一件</text>
            </view>

            <view
              v-if="isNowHour(hour)"
              class="now-marker"
              :style="{ top: `${(currentMinute / 60) * 100}%` }"
            >
              <view class="now-marker__line" />
              <text class="now-marker__pill">现在 {{ nowLabel }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="day-close">
        <text class="day-close__title">今日小结</text>
        <text class="day-close__text">
          {{ dayTotal ? `完成 ${dayDone} / ${dayTotal} · 待排 ${pendingCount}` : '今天还留着空白，随时可以收口' }}
        </text>
      </view>
    </view>
    </view>
    </scroll-view>

    <!-- 拖拽时全屏捕获触摸，避免手指移出条目后丢失 move/end -->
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
    <PromptSheet
      :open="promptOpen"
      title="记一件"
      placeholder="先放进待分配"
      @close="promptOpen = false"
      @submit="submitQuickAdd"
    />
    <OptionSheet
      :open="pendingPickHour != null"
      title="安排哪一件"
      :options="pendingTasks.map((task) => task.title)"
      @close="closePendingPick"
      @select="onPendingPick"
    />
    <OptionSheet
      :open="!!scheduleTaskId"
      title="安排时间"
      :options="scheduleTimes"
      @close="closeSchedule"
      @select="onSchedulePick"
    />
  </view>
</template>

<style scoped>
/* .page-root / .page-scroll / .drag-capture / .task-drag* / .add-row 骨架样式在 theme.css 全局共享 */

.scroll-inner {
  display: flex;
  flex-direction: column;
}

.section {
  flex: 1;
  display: flex;
  flex-direction: column;
}


.notice-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin-bottom: 24rpx;
  padding: 20rpx 28rpx;
  border-radius: 32rpx;
  background: var(--md-color-error-container);
}

.notice-banner__text {
  flex: 1;
  font-size: var(--md-type-body-medium);
  line-height: 1.4;
  color: var(--wc-accent-danger-text);
}

.notice-banner__action {
  flex-shrink: 0;
  font-size: var(--md-type-body-medium);
  font-weight: 600;
  color: var(--md-color-error);
}

.section__title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16rpx;
}


.section__back {
  flex-shrink: 0;
  margin-top: 12rpx;
  min-height: var(--md-touch-min);
  display: inline-flex;
  align-items: center;
  font-size: var(--md-type-body-small);
  color: var(--md-color-script);
}

.day-nav {
  display: block;
  margin-top: 12rpx;
}

.day-progress-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 20rpx;
  gap: 16rpx;
}

.day-progress-row__frac {
  font-family: var(--md-font-num);
  font-size: var(--md-type-body-small);
  color: var(--md-color-script);
  font-variant-numeric: tabular-nums;
}

.day-progress-row__fab {
  min-height: var(--md-touch-min);
  padding: 0 28rpx;
  display: inline-flex;
  align-items: center;
  border-radius: 999rpx;
  background: var(--md-color-primary);
  color: var(--md-color-on-primary);
  font-size: var(--md-type-label-large);
  font-weight: 500;
}

.day-progress-row__fab text {
  color: inherit;
  font-size: inherit;
  font-weight: inherit;
}

.day-progress-row__fab:active { opacity: 0.88; }

.day-growth {
  margin-top: 16rpx;
}

/* 待排期 · 收集箱 */
.pending {
  position: relative;
  background: var(--md-color-secondary-container);
  border-radius: 40rpx;
  padding: 28rpx;
  margin-bottom: var(--md-spacing-xl);
}

.pending__head {
  display: flex;
  align-items: center;
  gap: var(--md-spacing-sm);
  margin-bottom: var(--md-spacing-sm);
}

.pending__title {
  color: var(--md-color-on-surface);
}

.pending__cta {
  align-self: center;
  min-height: var(--md-touch-min);
  margin: 8rpx auto 16rpx;
  padding: 0 32rpx;
  border-radius: 999rpx;
  background: var(--md-color-primary);
  color: var(--md-color-on-primary);
  display: inline-flex;
  align-items: center;
  font-size: var(--md-type-label-large);
  font-weight: 500;
}

.pending__cta text {
  color: inherit;
  font-size: inherit;
}


.schedule-label {
  margin: 28rpx 0 20rpx;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16rpx;
}

.schedule-label__title {
  color: var(--md-color-on-surface);
}

.schedule-label__script {
  font-family: var(--md-font-script);
  font-size: 32rpx;
  color: var(--md-color-muted);
}

.schedule-table {
  flex: 1;
}

.schedule-row {
  display: flex;
  align-items: stretch;
  min-height: var(--md-slot-row-min);
  position: relative;
}

.schedule-row--active .schedule-row__body {
  background: var(--md-color-drop-tint);
  border-radius: 0 var(--md-shape-md) var(--md-shape-md) 0;
}

.schedule-row--drop .schedule-row__body {
  background: var(--md-color-drop-tint-strong);
  border-radius: 0 var(--md-shape-md) var(--md-shape-md) 0;
}

.schedule-row--past {
  opacity: 0.55;
}

.task-drag--schedule {
  width: 100%;
}

.schedule-row__hour {
  width: var(--md-slot-hour-width);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: var(--md-spacing-md);
  font-family: var(--md-font-num);
  font-size: var(--md-type-body-small);
  font-weight: 500;
  color: var(--md-color-on-surface-variant);
  font-variant-numeric: tabular-nums;
}

.schedule-row__body {
  flex: 1;
  min-width: 0;
  padding: var(--md-spacing-sm) var(--md-spacing-sm) var(--md-spacing-sm) var(--md-spacing-md);
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-left: 1rpx solid var(--wc-border-hairline);
  position: relative;
}

.schedule-row--toned .schedule-row__body {
  border-left-color: transparent;
  background: transparent;
}

.schedule-row--toned .schedule-row__body::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 0 var(--md-shape-sm) var(--md-shape-sm) 0;
  background: var(--slot-role, transparent);
  opacity: 0.1;
  pointer-events: none;
}

.schedule-row__role-rail {
  position: absolute;
  left: 0;
  top: 12rpx;
  bottom: 12rpx;
  width: 6rpx;
  border-radius: 0 6rpx 6rpx 0;
  background: var(--slot-role, var(--md-color-primary));
  z-index: 1;
}

/* 空时段：+ 贴在引导线上 */
.slot-empty {
  border-radius: 32rpx;
  min-height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  padding: 0 24rpx;
  margin: 0;
  background: var(--wc-bg-sunken);
}

.slot-empty__plus {
  margin-left: auto;
  font-size: var(--md-type-body-small);
  line-height: 1;
  color: var(--md-color-script);
  font-weight: 500;
}

.slot-empty__text {
  font-size: var(--md-type-body-small);
  color: var(--text-muted);
}

.slot-span {
  min-height: 72rpx;
  display: flex;
  align-items: center;
  padding: 0 20rpx;
  border-radius: 24rpx;
  background: var(--bg-sage);
}

.slot-span__text {
  font-size: var(--md-type-body-small);
  color: var(--text-secondary);
}

.slot-empty:active {
  opacity: 0.75;
}

.day-close {
  margin: 32rpx 0 16rpx;
  padding: 24rpx 28rpx;
  border-radius: 28rpx;
  background: var(--bg-sage);
}

.day-close__title {
  display: block;
  font-size: var(--md-type-body-medium);
  color: var(--md-color-script);
}

.day-close__text {
  display: block;
  margin-top: 6rpx;
  font-size: var(--md-type-body-small);
  color: var(--text-secondary);
}

/* 拖拽中：实面投放反馈（无虚线） */
.page--dragging .slot-empty {
  background: var(--md-color-surface-container-low);
  border-radius: var(--md-shape-sm);
}

.schedule-row--drop .slot-empty {
  background: var(--md-color-drop-tint);
}

.schedule-row__more {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: var(--md-spacing-xs);
  font-size: var(--md-type-body-small);
  color: var(--md-color-muted);
  min-height: var(--md-touch-min);
  padding-left: var(--md-spacing-xs);
  margin-top: var(--md-spacing-xs);
}

.schedule-row__more-text {
  font-size: var(--md-type-body-small);
  color: var(--md-color-script);
}

/* "现在"指示线：定位在当前小时行内，分钟精度 */
.now-marker {
  position: absolute;
  left: var(--md-slot-hour-width);
  right: 0;
  z-index: 3;
  pointer-events: none;
  display: flex;
  align-items: center;
}

/* 一次性布局尺寸（"现在"指示线细节） */
.now-marker__line {
  flex: 1;
  height: 4rpx;
  background: var(--md-color-secondary);
  border-radius: 2rpx;
}

.now-marker__pill {
  flex-shrink: 0;
  margin-left: var(--md-spacing-xs);
  padding: 2rpx 12rpx;
  background: var(--md-color-secondary);
  color: var(--md-color-on-secondary);
  font-size: var(--md-type-label-small);
  font-family: var(--md-font-num);
  border-radius: var(--md-button-radius);
  line-height: 1.6;
}

/* 拖拽宿主：长按整卡可拖，无独立手柄（.task-drag* 在 theme.css 共享） */
.page--dragging .task-drag,
.page--dragging .schedule-row,
.page--dragging .pending {
  transition: none !important;
}

.add-inline {
  display: flex;
  align-items: center;
  gap: var(--md-spacing-sm);
  flex-wrap: nowrap;
  padding: var(--md-spacing-xs);
  background: var(--md-color-surface);
  border: var(--md-stroke-hairline) solid var(--md-color-outline-variant);
  border-radius: var(--md-textfield-radius);
}

.add-inline__input {
  flex: 1;
  min-width: 160rpx;
  min-height: 72rpx;
  border: none !important;
  background: transparent !important;
  padding: 0 var(--md-spacing-sm) !important;
}

.add-inline__ok {
  flex-shrink: 0;
  min-height: var(--md-touch-min-sm);
  min-width: auto;
  padding: 0 var(--md-spacing-md);
}

.add-inline__cancel {
  flex-shrink: 0;
  min-height: var(--md-touch-min-sm);
  min-width: auto;
  padding: 0 var(--md-spacing-md);
}
</style>
