import { reactive, computed, ref } from 'vue'
import type { AppData, DailyTask, Role, RoleStatus, WeeklyTask } from '@/types'
import { SUGGESTED_ROLE_MAX } from '@/constants/defaultRoles'
import { loadData, saveData, pickColorIndex } from '@/services/storage'
import {
  createId,
  formatDate,
  getWeekDates,
  getWeekKey,
  weekdayLabel,
} from '@/utils/date'
import {
  isAnimalType,
  pickAnimalForRole,
  type AnimalType,
} from '@/constants/animalIcons'
import { syncTaskReminders } from '@/services/taskReminders'

const FOCUS_DATE_KEY = 'weekly_compass_focus_date'

function todayDate(): string {
  return formatDate(new Date())
}

/** 冷启动回到今天；旧版曾把查看日期写入本地，启动时清掉以免停在历史周。 */
function loadFocusDate(): string {
  try {
    uni.removeStorageSync(FOCUS_DATE_KEY)
  } catch {
    /* ignore */
  }
  return todayDate()
}

const state = reactive<AppData>(loadData())
/** 今日与本周共用的查看日期，翻周后两个 Tab 看到同一周。不持久化。 */
const focusDate = ref(loadFocusDate())

function persist() {
  const ok = saveData({
    roles: [...state.roles],
    weeklyTasks: [...state.weeklyTasks],
    dailyTasks: [...state.dailyTasks],
  })
  if (!ok) {
    try {
      uni.showToast({ title: '保存失败，请清理存储空间', icon: 'none' })
    } catch {
      /* ignore */
    }
  }
  syncTaskReminders(state.dailyTasks, (id) => state.roles.find((r) => r.id === id)?.name ?? '')
}

export function useStore() {
  const sortedRoles = computed(() =>
    [...state.roles]
      .filter((r) => r.status !== 'archived')
      .sort((a, b) => a.sortOrder - b.sortOrder)
  )

  const activeRoles = computed(() =>
    sortedRoles.value.filter((r) => r.status === 'active')
  )

  const archivedRoles = computed(() =>
    [...state.roles]
      .filter((r) => r.status === 'archived')
      .sort((a, b) => a.sortOrder - b.sortOrder)
  )

  function getRole(id: string) {
    return state.roles.find((r) => r.id === id)
  }

  function usedAvatarKeys(): AnimalType[] {
    return state.roles
      .map((r) => r.avatarKey)
      .filter((k): k is AnimalType => isAnimalType(k))
  }

  function addRole(name: string, goal = '') {
    const trimmed = name.trim()
    const role: Role = {
      id: createId(),
      name: trimmed,
      goal: goal.trim(),
      sortOrder: state.roles.length,
      colorIndex: pickColorIndex(new Set(state.roles.map((r) => r.colorIndex))),
      avatarKey: pickAnimalForRole(trimmed, usedAvatarKeys()),
      status: 'active',
    }
    state.roles.push(role)
    persist()
    return role
  }

  function updateRole(
    id: string,
    patch: Partial<Pick<Role, 'name' | 'goal' | 'colorIndex' | 'avatarKey' | 'status'>>
  ) {
    const role = state.roles.find((r) => r.id === id)
    if (!role) return
    if (patch.name !== undefined) role.name = patch.name.trim()
    if (patch.goal !== undefined) role.goal = patch.goal.trim()
    if (patch.colorIndex !== undefined) role.colorIndex = patch.colorIndex
    if (patch.avatarKey !== undefined && isAnimalType(patch.avatarKey)) {
      role.avatarKey = patch.avatarKey
    }
    if (patch.status !== undefined) role.status = patch.status
    persist()
  }

  function setRoleStatus(id: string, status: RoleStatus) {
    updateRole(id, { status })
  }

  function roleImpact(id: string) {
    const weekly = state.weeklyTasks.filter((t) => t.roleId === id).length
    const daily = state.dailyTasks.filter((t) => t.roleId === id).length
    return { weekly, daily, total: weekly + daily }
  }

  function roleAvatarKey(roleId: string | null): AnimalType {
    if (!roleId) return 'cat'
    const role = state.roles.find((r) => r.id === roleId)
    if (role && isAnimalType(role.avatarKey)) return role.avatarKey
    return 'cat'
  }

  function deleteRole(id: string) {
    state.roles = state.roles.filter((r) => r.id !== id)
    state.weeklyTasks = state.weeklyTasks.filter((t) => t.roleId !== id)
    state.dailyTasks = state.dailyTasks.filter((t) => t.roleId !== id)
    persist()
  }

  function weeklyTasksFor(weekKey: string, roleId?: string) {
    return state.weeklyTasks.filter(
      (t) => t.weekKey === weekKey && (roleId ? t.roleId === roleId : true)
    )
  }

  function addWeeklyTask(roleId: string, weekKey: string, title: string) {
    const task: WeeklyTask = {
      id: createId(),
      roleId,
      weekKey,
      title: title.trim(),
      done: false,
    }
    state.weeklyTasks.push(task)
    persist()
    return task
  }

  /** 周完成 ↔ 关联日任务：勾本周也勾所有关联日；取消则全部取消 */
  function syncDailiesDoneFromWeekly(weeklyTaskId: string, done: boolean) {
    for (const t of state.dailyTasks) {
      if (t.weeklyTaskId === weeklyTaskId) t.done = done
    }
  }

  /** 返回切换后的 done 状态，页面据此触发庆祝/撤销 */
  function toggleWeeklyTask(id: string) {
    const task = state.weeklyTasks.find((t) => t.id === id)
    if (!task) return undefined
    task.done = !task.done
    syncDailiesDoneFromWeekly(id, task.done)
    persist()
    return task.done
  }

  function deleteWeeklyTask(id: string) {
    state.weeklyTasks = state.weeklyTasks.filter((t) => t.id !== id)
    state.dailyTasks = state.dailyTasks.filter((t) => t.weeklyTaskId !== id)
    persist()
  }

  /** 将 daily task 转回 weekly task，同时删除该 daily task */
  function dailyToWeekly(dailyId: string, roleId: string, wKey: string) {
    const daily = state.dailyTasks.find((t) => t.id === dailyId)
    if (!daily) return null
    const weekly: WeeklyTask = {
      id: createId(),
      roleId,
      weekKey: wKey,
      title: daily.title,
      done: false,
    }
    state.weeklyTasks.push(weekly)
    state.dailyTasks = state.dailyTasks.filter((t) => t.id !== dailyId)
    persist()
    return weekly
  }

  function dailyTasksFor(date: string, roleId?: string) {
    return state.dailyTasks.filter(
      (t) => t.date === date && (roleId ? t.roleId === roleId : true)
    )
  }

  function addDailyTask(
    date: string,
    title: string,
    roleId: string | null = null,
    weeklyTaskId: string | null = null,
    hour: number | null = null,
    span = 1
  ) {
    const task: DailyTask = {
      id: createId(),
      roleId,
      date,
      hour,
      span: hour == null ? 1 : Math.min(4, Math.max(1, Math.round(span))),
      title: title.trim(),
      done: false,
      weeklyTaskId,
    }
    state.dailyTasks.push(task)
    persist()
    return task
  }

  function addDailyFromWeekly(
    weeklyTask: WeeklyTask,
    date: string,
    hour: number | null = null
  ) {
    const exists = state.dailyTasks.some(
      (t) =>
        t.weeklyTaskId === weeklyTask.id &&
        t.date === date &&
        t.hour === hour
    )
    if (exists) return null
    return addDailyTask(
      date,
      weeklyTask.title,
      weeklyTask.roleId,
      weeklyTask.id,
      hour
    )
  }

  function taskSpan(task: DailyTask) {
    return task.span >= 1 ? task.span : 1
  }

  function dailyTasksForHour(date: string, hour: number) {
    return state.dailyTasks.filter((t) => t.date === date && t.hour === hour)
  }

  function dailyTaskCoveringHour(date: string, hour: number) {
    return state.dailyTasks.find((t) => {
      if (t.date !== date || t.hour == null) return false
      const span = taskSpan(t)
      return hour > t.hour && hour < t.hour + span
    })
  }

  function setDailyTaskSpan(id: string, span: number) {
    const task = state.dailyTasks.find((t) => t.id === id)
    if (!task) return
    task.span = Math.min(4, Math.max(1, Math.round(span)))
    persist()
  }

  function dailyTasksUnscheduled(date: string) {
    return state.dailyTasks.filter((t) => t.date === date && t.hour == null)
  }

  /** 关联每日任务的完成状态写回本周大石头 */
  function syncWeeklyDoneFromDailies(weeklyTaskId: string) {
    const weekly = state.weeklyTasks.find((t) => t.id === weeklyTaskId)
    if (!weekly) return
    weekly.done = state.dailyTasks.some(
      (t) => t.weeklyTaskId === weeklyTaskId && t.done
    )
  }

  /** 返回切换后的 done 状态，页面据此触发庆祝/撤销 */
  function toggleDailyTask(id: string) {
    const task = state.dailyTasks.find((t) => t.id === id)
    if (!task) return undefined
    task.done = !task.done
    if (task.weeklyTaskId) syncWeeklyDoneFromDailies(task.weeklyTaskId)
    persist()
    return task.done
  }

  function updateDailyTask(id: string, title: string) {
    const trimmed = title.trim()
    const task = state.dailyTasks.find((t) => t.id === id)
    if (!task) return
    // 空标题不删：避免失焦误清；删除走左滑
    if (!trimmed) return
    task.title = trimmed
    persist()
  }

  function updateWeeklyTask(id: string, title: string) {
    const trimmed = title.trim()
    const task = state.weeklyTasks.find((t) => t.id === id)
    if (!task) return
    if (!trimmed) return
    task.title = trimmed
    persist()
  }

  function deleteDailyTask(id: string) {
    const task = state.dailyTasks.find((t) => t.id === id)
    state.dailyTasks = state.dailyTasks.filter((t) => t.id !== id)
    if (task?.weeklyTaskId) syncWeeklyDoneFromDailies(task.weeklyTaskId)
    persist()
  }

  function moveDailyTaskHour(id: string, hour: number | null) {
    const task = state.dailyTasks.find((t) => t.id === id)
    if (!task || task.hour === hour) return
    task.hour = hour
    persist()
  }

  function moveDailyTaskDate(id: string, date: string) {
    const task = state.dailyTasks.find((t) => t.id === id)
    if (!task || task.date === date) return false
    if (
      task.weeklyTaskId &&
      state.dailyTasks.some(
        (t) => t.id !== id && t.weeklyTaskId === task.weeklyTaskId && t.date === date
      )
    ) {
      return false
    }
    task.date = date
    persist()
    return true
  }

  function setFocusDate(date: string) {
    focusDate.value = date
  }

  function resetFocusDateToToday() {
    focusDate.value = todayDate()
  }

  function updateWeeklyTaskRole(id: string, newRoleId: string) {
    const task = state.weeklyTasks.find((t) => t.id === id)
    if (!task || task.roleId === newRoleId) return
    task.roleId = newRoleId
    persist()
  }

  /** 复制本周要务到目标周（不携带完成状态），返回复制的条数；提示由调用方负责 */
  function copyWeekTasks(fromWeek: string, toWeek: string, taskIds?: string[]) {
    const source = weeklyTasksFor(fromWeek).filter((t) =>
      taskIds ? taskIds.includes(t.id) : true
    )
    source.forEach((t) => {
      addWeeklyTask(t.roleId, toWeek, t.title)
    })
    return source.length
  }

  function weekProgress(weekKey: string, roleId?: string) {
    const tasks = weeklyTasksFor(weekKey, roleId)
    return {
      done: tasks.filter((t) => t.done).length,
      total: tasks.length,
    }
  }

  function dayProgress(date: string) {
    const tasks = dailyTasksFor(date)
    return {
      done: tasks.filter((t) => t.done).length,
      total: tasks.length,
    }
  }

  function roleScheduledCount(roleId: string, weekKey: string) {
    const dates = new Set(getWeekDates(weekKey).map((d) => formatDate(d)))
    return state.dailyTasks.filter(
      (t) => t.roleId === roleId && dates.has(t.date) && t.hour != null
    ).length
  }

  function progressHint(done: number, total: number, emptyText: string) {
    if (!total) return emptyText
    return `${done} / ${total}`
  }

  /** 角色 → CSS 色令牌；无角色时回退主色（如待分配的无角色任务） */
  function roleColorVar(roleId: string | null): string {
    const role = roleId ? state.roles.find((r) => r.id === roleId) : undefined
    return role ? `var(--md-role-${role.colorIndex})` : 'var(--md-color-primary)'
  }

  /** 角色 pastel 洗底渐变 */
  function roleWashVar(roleId: string | null): string {
    const role = roleId ? state.roles.find((r) => r.id === roleId) : undefined
    return role ? `var(--md-role-wash-${role.colorIndex})` : 'var(--md-role-wash-2)'
  }

  /** 角色标签浅底 */
  function roleTagVar(roleId: string | null): string {
    const role = roleId ? state.roles.find((r) => r.id === roleId) : undefined
    return role ? `var(--md-role-tag-${role.colorIndex})` : 'var(--md-color-primary-light)'
  }

  /** 周要务已排到本周哪几天（由关联 daily task 反查），返回去重的"周X"标签 */
  function weekDayTags(weeklyTaskId: string, weekKey: string): string[] {
    const dates = getWeekDates(weekKey).map((d) => formatDate(d))
    return dates
      .map((date, i) =>
        state.dailyTasks.some(
          (t) => t.weeklyTaskId === weeklyTaskId && t.date === date
        )
          ? `周${weekdayLabel(i)}`
          : ''
      )
      .filter(Boolean)
  }

  // ---- 撤销支持：快照为浅拷贝对象数组，避免响应式对象被原地修改污染快照 ----

  interface TaskSnapshot {
    weeklyTasks: WeeklyTask[]
    dailyTasks: DailyTask[]
  }

  interface AppSnapshot extends TaskSnapshot {
    roles: Role[]
  }

  function captureTasks(): TaskSnapshot {
    return {
      weeklyTasks: state.weeklyTasks.map((t) => ({ ...t })),
      dailyTasks: state.dailyTasks.map((t) => ({ ...t })),
    }
  }

  function restoreTasks(snap: TaskSnapshot) {
    state.weeklyTasks = snap.weeklyTasks
    state.dailyTasks = snap.dailyTasks
    persist()
  }

  function captureApp(): AppSnapshot {
    return {
      roles: state.roles.map((r) => ({ ...r })),
      weeklyTasks: state.weeklyTasks.map((t) => ({ ...t })),
      dailyTasks: state.dailyTasks.map((t) => ({ ...t })),
    }
  }

  function restoreApp(snap: AppSnapshot) {
    state.roles = snap.roles
    state.weeklyTasks = snap.weeklyTasks
    state.dailyTasks = snap.dailyTasks
    persist()
  }

  return {
    state,
    sortedRoles,
    activeRoles,
    archivedRoles,
    suggestedRoleMax: SUGGESTED_ROLE_MAX,
    currentWeekKey: computed(() => getWeekKey()),
    focusDate,
    setFocusDate,
    resetFocusDateToToday,
    today: computed(() => formatDate(new Date())),
    getRole,
    addRole,
    updateRole,
    roleAvatarKey,
    setRoleStatus,
    roleImpact,
    deleteRole,
    weeklyTasksFor,
    weekProgress,
    dayProgress,
    roleScheduledCount,
    progressHint,
    addWeeklyTask,
    toggleWeeklyTask,
    deleteWeeklyTask,
    dailyToWeekly,
    dailyTasksFor,
    dailyTasksForHour,
    dailyTaskCoveringHour,
    dailyTasksUnscheduled,
    setDailyTaskSpan,
    addDailyTask,
    addDailyFromWeekly,
    toggleDailyTask,
    updateDailyTask,
    deleteDailyTask,
    updateWeeklyTask,
    updateWeeklyTaskRole,
    moveDailyTaskHour,
    moveDailyTaskDate,
    copyWeekTasks,
    roleColorVar,
    roleWashVar,
    roleTagVar,
    weekDayTags,
    captureTasks,
    restoreTasks,
    captureApp,
    restoreApp,
  }
}
