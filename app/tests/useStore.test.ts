import assert from 'node:assert/strict'
import test from 'node:test'

const stored = {
  roles: [
    {
      id: 'role-1',
      name: '个人',
      goal: '',
      sortOrder: 0,
      colorIndex: 0,
      avatarKey: 'cat',
      status: 'active',
    },
  ],
  weeklyTasks: [
    {
      id: 'weekly-1',
      roleId: 'role-1',
      weekKey: '2026-12-21',
      title: '锻炼',
      done: true,
    },
  ],
  dailyTasks: [
    {
      id: 'daily-1',
      roleId: 'role-1',
      date: '2026-12-23',
      hour: 8,
      span: 1,
      title: '锻炼',
      done: true,
      weeklyTaskId: 'weekly-1',
    },
  ],
}

Object.assign(globalThis, {
  uni: {
    getStorageSync(key: string) {
      return key === 'weekly_compass_data' ? JSON.stringify(stored) : ''
    },
    setStorageSync() {},
    removeStorageSync() {},
    showToast() {},
  },
})

test('deleting the last completed daily task clears its weekly task completion', async () => {
  const { useStore } = await import('../src/composables/useStore')
  const store = useStore()

  store.deleteDailyTask('daily-1')

  assert.equal(store.state.weeklyTasks[0]?.done, false)
})
