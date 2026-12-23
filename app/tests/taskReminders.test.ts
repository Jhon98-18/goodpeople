import assert from 'node:assert/strict'
import test from 'node:test'

const storage = new Map<string, unknown>()
const prefsWrites = new Map<string, string>()
let notificationCheckThrows = false
let exactCalls = 0
let inexactCalls = 0

class MockIntent {
  constructor(_action: string) {}
  setClassName() {}
  putExtra() {}
  setData() {}
}

class MockChannel {
  constructor(_id: string, _name: string, _importance: number) {}
  enableVibration() {}
}

const alarmManager = {
  canScheduleExactAlarms: () => false,
  cancel() {},
  setExactAndAllowWhileIdle() {
    exactCalls += 1
  },
  setExact() {
    exactCalls += 1
  },
  set() {
    inexactCalls += 1
  },
}

const notificationManager = {
  areNotificationsEnabled() {
    if (notificationCheckThrows) throw new Error('binder failure')
    return true
  },
  createNotificationChannel() {},
}

const editor = {
  putString(key: string, value: string) {
    prefsWrites.set(key, value)
    return editor
  },
  apply() {},
}

const main = {
  getSystemService(name: string) {
    return name === 'alarm' ? alarmManager : notificationManager
  },
  getSharedPreferences() {
    return { edit: () => editor }
  },
  getPackageName: () => 'com.weeklycompass.app',
}

Object.assign(globalThis, {
  uni: {
    getStorageSync: (key: string) => storage.get(key) ?? '',
    setStorageSync: (key: string, value: unknown) => storage.set(key, value),
  },
  plus: {
    os: { name: 'Android' },
    android: {
      runtimeMainActivity: () => main,
      importClass(value: unknown) {
        if (typeof value !== 'string') return value
        if (value === 'android.os.Build$VERSION') return { SDK_INT: 33 }
        if (value === 'android.content.Intent') return MockIntent
        if (value === 'android.app.NotificationChannel') return MockChannel
        if (value === 'android.app.AlarmManager') return { RTC_WAKEUP: 0 }
        if (value === 'android.app.PendingIntent') {
          return {
            FLAG_UPDATE_CURRENT: 1,
            FLAG_IMMUTABLE: 2,
            getBroadcast: () => ({ cancel() {} }),
          }
        }
        return {}
      },
    },
  },
})

const remindersPromise = import('../src/services/taskReminders')

test('permission check failures are treated as notifications unavailable', async () => {
  const reminders = await remindersPromise
  notificationCheckThrows = true

  reminders.refreshNotifyPermission()

  assert.equal(reminders.notifyDenied.value, true)
  notificationCheckThrows = false
})

async function scheduleTomorrow() {
  const reminders = await remindersPromise
  exactCalls = 0
  inexactCalls = 0
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const date = [
    tomorrow.getFullYear(),
    String(tomorrow.getMonth() + 1).padStart(2, '0'),
    String(tomorrow.getDate()).padStart(2, '0'),
  ].join('-')

  reminders.syncTaskReminders(
    [{
      id: 'daily-1',
      roleId: null,
      date,
      hour: 20,
      span: 1,
      title: '回顾今天',
      done: false,
      weeklyTaskId: null,
    }],
    () => '',
    { force: true },
  )
}

test('missing exact-alarm permission schedules an inexact reminder directly', async () => {
  await scheduleTomorrow()
  assert.equal(exactCalls, 0)
  assert.equal(inexactCalls, 1)
})

test('boot reminder preferences include the scheduled notification ids', async () => {
  prefsWrites.clear()
  await scheduleTomorrow()
  assert.equal(prefsWrites.has('ids'), true)
})
