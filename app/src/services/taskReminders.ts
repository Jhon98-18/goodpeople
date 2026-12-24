import { ref } from 'vue'
import type { DailyTask } from '@/types'
import { formatDate, parseDate } from '@/utils/date'
import { formatHour, isValidHour } from '@/utils/timeSlots'

const CHANNEL_ID = 'weekly-compass-task'
const PLAN_KEY = 'task-reminder-plan'
const IDS_KEY = 'task-reminder-ids'
const ACTION = 'com.weeklycompass.app.TASK_REMIND'
const RECEIVER = 'com.weeklycompass.app.TaskReminderReceiver'
const PREFS = 'weekly_compass_reminders'
const HORIZON_MS = 30 * 24 * 60 * 60 * 1000

export const notifyDenied = ref(false)
export const exactAlarmDenied = ref(false)

export interface ReminderPlanItem {
  taskId: string
  date: string
  hour: number
  title: string
  body: string
  fireAt: number
  delaySec: number
  nid: number
}

type AndroidAny = any

function isAndroidApp(): boolean {
  try {
    return typeof plus !== 'undefined' && plus.os?.name === 'Android'
  } catch {
    return false
  }
}

function androidSdkInt(): number {
  try {
    const version = plus.android.importClass('android.os.Build$VERSION') as AndroidAny
    return Number(version.SDK_INT) || 0
  } catch {
    return 0
  }
}

function mainActivity(): AndroidAny {
  return plus.android.runtimeMainActivity()
}

function notificationsEnabled(): boolean {
  if (!isAndroidApp()) return false
  try {
    const main = mainActivity()
    const nm = main.getSystemService('notification')
    return nm.areNotificationsEnabled() !== false
  } catch {
    return false
  }
}

function canExactAlarm(): boolean {
  if (!isAndroidApp()) return true
  if (androidSdkInt() < 31) return true
  try {
    const main = mainActivity()
    const am = main.getSystemService('alarm')
    plus.android.importClass(am)
    if (typeof am.canScheduleExactAlarms === 'function') {
      return am.canScheduleExactAlarms() !== false
    }
  } catch {
    /* ignore */
  }
  return false
}

export function refreshNotifyPermission() {
  notifyDenied.value = isAndroidApp() && !notificationsEnabled()
  exactAlarmDenied.value = isAndroidApp() && !canExactAlarm()
}

export function openNotificationSettings() {
  if (!isAndroidApp()) return
  try {
    const main = mainActivity()
    const Intent = plus.android.importClass('android.content.Intent') as AndroidAny
    const intent = new Intent('android.settings.APP_NOTIFICATION_SETTINGS')
    intent.putExtra('android.provider.extra.APP_PACKAGE', String(main.getPackageName()))
    main.startActivity(intent)
  } catch (err) {
    console.warn('[remind] settings', err)
  }
}

export function openExactAlarmSettings() {
  if (!isAndroidApp()) return
  try {
    const main = mainActivity()
    const Intent = plus.android.importClass('android.content.Intent') as AndroidAny
    const Uri = plus.android.importClass('android.net.Uri') as AndroidAny
    const intent = new Intent('android.settings.REQUEST_SCHEDULE_EXACT_ALARM')
    intent.setData(Uri.parse(`package:${main.getPackageName()}`))
    main.startActivity(intent)
  } catch (err) {
    console.warn('[remind] exact-alarm settings', err)
  }
}

function requestNotificationPermission(done: () => void) {
  if (!isAndroidApp() || androidSdkInt() < 33 || notificationsEnabled()) {
    done()
    return
  }
  plus.android.requestPermissions(
    ['android.permission.POST_NOTIFICATIONS'],
    () => done(),
    () => done(),
  )
}

function fireAtMs(date: string, hour: number): number {
  const at = parseDate(date)
  at.setHours(hour, 0, 0, 0)
  return at.getTime()
}

function reminderBody(date: string, hour: number, role: string, now: Date): string {
  const when =
    date === formatDate(now)
      ? `今天 ${formatHour(hour)}`
      : `${parseDate(date).getMonth() + 1}月${parseDate(date).getDate()}日 ${formatHour(hour)}`
  return role ? `${when} · ${role}` : when
}

function requestCode(taskId: string): number {
  let h = 0
  for (let i = 0; i < taskId.length; i++) h = (Math.imul(31, h) + taskId.charCodeAt(i)) | 0
  return (Math.abs(h) % 2000000000) + 1
}

/** 未完成、已排进未来整点、30 天内的今日任务。同一时刻各一条。 */
export function planTaskReminders(
  tasks: readonly DailyTask[],
  roleName: (roleId: string | null) => string,
  now: Date,
): ReminderPlanItem[] {
  const start = now.getTime()
  const end = start + HORIZON_MS
  const items: ReminderPlanItem[] = []
  for (const task of tasks) {
    if (task.done || !task.title.trim() || !isValidHour(task.hour)) continue
    const fireAt = fireAtMs(task.date, task.hour)
    if (fireAt <= start || fireAt > end) continue
    const delaySec = Math.ceil((fireAt - start) / 1000)
    if (delaySec < 1) continue
    items.push({
      taskId: task.id,
      date: task.date,
      hour: task.hour,
      title: task.title.trim(),
      body: reminderBody(task.date, task.hour, roleName(task.roleId), now),
      fireAt,
      delaySec,
      nid: requestCode(task.id),
    })
  }
  items.sort((a, b) => a.fireAt - b.fireAt || a.taskId.localeCompare(b.taskId))
  return items
}

function planKey(items: readonly ReminderPlanItem[]): string {
  return items.map((item) => `${item.taskId}|${item.fireAt}|${item.title}|${item.body}`).join('\n')
}

function readPlanKey(): string {
  try {
    return String(uni.getStorageSync(PLAN_KEY) || '')
  } catch {
    return ''
  }
}

function writePlanKey(key: string) {
  try {
    uni.setStorageSync(PLAN_KEY, key)
  } catch {
    /* ignore */
  }
}

function readIds(): number[] {
  try {
    const raw = uni.getStorageSync(IDS_KEY)
    if (Array.isArray(raw)) return raw.map(Number).filter((n) => n > 0)
    if (typeof raw === 'string' && raw) {
      return raw.split(',').map(Number).filter((n) => n > 0)
    }
  } catch {
    /* ignore */
  }
  return []
}

function writeIds(ids: number[]) {
  try {
    uni.setStorageSync(IDS_KEY, ids.join(','))
  } catch {
    /* ignore */
  }
}

/** 开机后 Java BootCompletedReceiver 读这份计划重排闹钟 */
function persistPlanForBoot(items: readonly ReminderPlanItem[]) {
  try {
    const main = mainActivity()
    const json = JSON.stringify(
      items.map((item) => ({
        nid: item.nid,
        fireAt: item.fireAt,
        title: item.title,
        body: item.body,
        date: item.date,
      })),
    )
    const prefs = main.getSharedPreferences(PREFS, 0)
    plus.android.importClass(prefs)
    const editor = prefs.edit()
    editor.putString('plan', json)
    editor.putString('ids', JSON.stringify(items.map((item) => item.nid)))
    editor.apply()
  } catch (err) {
    console.warn('[remind] persist boot plan', err)
  }
}

function ensureChannelNative() {
  if (androidSdkInt() < 26) return
  try {
    const main = mainActivity()
    const nm = main.getSystemService('notification')
    plus.android.importClass(nm)
    const Channel = plus.android.importClass('android.app.NotificationChannel') as AndroidAny
    const channel = new Channel(CHANNEL_ID, '任务到点提醒', 4)
    channel.enableVibration(true)
    nm.createNotificationChannel(channel)
  } catch (err) {
    console.warn('[remind] channel', err)
  }
}

function pendingFlags(): number {
  const PendingIntent = plus.android.importClass('android.app.PendingIntent') as AndroidAny
  let flags = PendingIntent.FLAG_UPDATE_CURRENT as number
  if (androidSdkInt() >= 23) flags |= PendingIntent.FLAG_IMMUTABLE as number
  return flags
}

function buildReceiverIntent(main: AndroidAny): AndroidAny {
  const Intent = plus.android.importClass('android.content.Intent') as AndroidAny
  const intent = new Intent(ACTION)
  intent.setClassName(main, RECEIVER)
  return intent
}

function cancelAlarm(main: AndroidAny, nid: number) {
  const PendingIntent = plus.android.importClass('android.app.PendingIntent') as AndroidAny
  const intent = buildReceiverIntent(main)
  const pi = PendingIntent.getBroadcast(main, nid, intent, pendingFlags())
  const am = main.getSystemService('alarm')
  plus.android.importClass(am)
  am.cancel(pi)
  pi.cancel()
}

function scheduleAlarm(main: AndroidAny, item: ReminderPlanItem) {
  const PendingIntent = plus.android.importClass('android.app.PendingIntent') as AndroidAny
  const AlarmManager = plus.android.importClass('android.app.AlarmManager') as AndroidAny
  const intent = buildReceiverIntent(main)
  intent.putExtra('title', item.title)
  intent.putExtra('body', item.body)
  intent.putExtra('date', item.date)
  intent.putExtra('nid', item.nid)
  const pi = PendingIntent.getBroadcast(main, item.nid, intent, pendingFlags())
  const am = main.getSystemService('alarm')
  plus.android.importClass(am)
  const sdk = androidSdkInt()
  if (sdk >= 31 && !canExactAlarm()) {
    am.set(AlarmManager.RTC_WAKEUP, item.fireAt, pi)
    return
  }
  try {
    if (sdk >= 23) {
      am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, item.fireAt, pi)
    } else {
      am.setExact(AlarmManager.RTC_WAKEUP, item.fireAt, pi)
    }
  } catch {
    am.set(AlarmManager.RTC_WAKEUP, item.fireAt, pi)
  }
}

/** 计划有变，或冷启动时，取消旧闹钟后按当前任务重排。已过去的整点不补发。 */
export function syncTaskReminders(
  tasks: readonly DailyTask[],
  roleName: (roleId: string | null) => string,
  opts?: { force?: boolean },
) {
  if (!isAndroidApp()) return
  const next = planTaskReminders(tasks, roleName, new Date())
  const key = planKey(next)
  if (!opts?.force && key === readPlanKey()) return
  try {
    const main = mainActivity()
    ensureChannelNative()
    for (const nid of readIds()) cancelAlarm(main, nid)
    for (const item of next) scheduleAlarm(main, item)
    writeIds(next.map((item) => item.nid))
    writePlanKey(key)
    persistPlanForBoot(next)
    refreshNotifyPermission()
  } catch (err) {
    console.warn('[remind] sync', err)
  }
}

export function readLaunchRemindDate(): string {
  try {
    const main = mainActivity()
    const intent = main.getIntent()
    if (!intent) return ''
    plus.android.importClass(intent)
    const date = intent.getStringExtra('remind_date')
    if (date) {
      intent.removeExtra('remind_date')
      return String(date)
    }
  } catch {
    /* ignore */
  }
  return ''
}

let listening = false
let openHandler: ((date: string) => void) | null = null

function handleOpenFromIntent() {
  const date = readLaunchRemindDate()
  if (date && openHandler) openHandler(date)
}

export function initTaskReminders(onOpen: (date: string) => void, sync: () => void) {
  if (!isAndroidApp() || listening) return
  listening = true
  openHandler = onOpen
  requestNotificationPermission(() => {
    refreshNotifyPermission()
    handleOpenFromIntent()
    sync()
  })
  // App 热启动 / 点通知：newintent；App.vue onShow 再兜一层
  try {
    const ge = (plus as AndroidAny).globalEvent
    if (ge?.addEventListener) ge.addEventListener('newintent', handleOpenFromIntent)
  } catch {
    /* ignore */
  }
}
