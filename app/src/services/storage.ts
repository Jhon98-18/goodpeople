import type { AppData, DailyTask, Role, RoleStatus, WeeklyTask } from '@/types'
import { createId } from '@/utils/date'
import {
  isAnimalType,
  pickAnimalForRole,
  type AnimalType,
} from '@/constants/animalIcons'
import {
  DEFAULT_ROLE_SEEDS,
  seedGoalForName,
  shouldRepairSeedGoal,
} from '@/constants/defaultRoles'

const STORAGE_KEY = 'weekly_compass_data'
const BACKUP_KEY = 'weekly_compass_data_bak'

const ROLE_PALETTE_SIZE = 5

/** 取第一个未被占用的角色色索引；5 色全满则回到 0（允许循环复用） */
export function pickColorIndex(used: Set<number>): number {
  for (let i = 0; i < ROLE_PALETTE_SIZE; i++) {
    if (!used.has(i)) return i
  }
  return 0
}

function asRoleStatus(value: unknown): RoleStatus {
  if (value === 'paused' || value === 'archived' || value === 'active') return value
  return 'active'
}

function buildDefaultData(): AppData {
  const roles: Role[] = DEFAULT_ROLE_SEEDS.map((r, i) => ({
    ...r,
    id: createId(),
    sortOrder: i,
    colorIndex: i,
    status: 'active',
  }))
  return { roles, weeklyTasks: [], dailyTasks: [] }
}

function migrateRoles(roles: Partial<Role>[]): Role[] {
  const usedColors = new Set<number>()
  const usedAnimals = new Set<AnimalType>()
  return roles.map((r) => {
    const stored = r.colorIndex
    const colorIndex =
      typeof stored === 'number' && stored >= 0 && stored < ROLE_PALETTE_SIZE
        ? stored
        : pickColorIndex(usedColors)
    usedColors.add(colorIndex)

    let avatarKey = typeof r.avatarKey === 'string' ? r.avatarKey : ''
    if (!isAnimalType(avatarKey)) {
      avatarKey = pickAnimalForRole(r.name ?? '', usedAnimals)
    }
    usedAnimals.add(avatarKey as AnimalType)
    const name = typeof r.name === 'string' ? r.name : '未命名'
    let goal = typeof r.goal === 'string' ? r.goal : ''
    if (shouldRepairSeedGoal(name, goal)) {
      goal = seedGoalForName(name)
    }
    return {
      id: typeof r.id === 'string' && r.id ? r.id : createId(),
      name,
      goal,
      sortOrder: typeof r.sortOrder === 'number' ? r.sortOrder : 0,
      colorIndex,
      avatarKey,
      status: asRoleStatus(r.status),
    }
  })
}

function normalizeData(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null
  const parsed = raw as Partial<AppData>
  // 空 roles 合法（用户删光了），绝不能当成「没数据」整库重置
  if (!Array.isArray(parsed.roles)) return null

  const roles = migrateRoles(parsed.roles)
  const weeklyTasks = (Array.isArray(parsed.weeklyTasks) ? parsed.weeklyTasks : []) as WeeklyTask[]
  const dailyTasks = (Array.isArray(parsed.dailyTasks) ? parsed.dailyTasks : []).map(
    (t: DailyTask & { hour?: number | null; span?: number }) => ({
      ...t,
      hour: t.hour ?? null,
      span: typeof t.span === 'number' && t.span >= 1 ? Math.min(4, Math.round(t.span)) : 1,
    }),
  ) as DailyTask[]

  return { roles, weeklyTasks, dailyTasks }
}

function readRaw(): unknown {
  const raw = uni.getStorageSync(STORAGE_KEY)
  if (!raw) return null
  return typeof raw === 'string' ? JSON.parse(raw) : raw
}

function readBackup(): AppData | null {
  try {
    const raw = uni.getStorageSync(BACKUP_KEY)
    if (!raw) return null
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    return normalizeData(parsed)
  } catch {
    return null
  }
}

export function loadData(): AppData {
  try {
    const parsed = readRaw()
    if (parsed == null) {
      const data = buildDefaultData()
      saveData(data)
      return data
    }
    const data = normalizeData(parsed)
    if (data) {
      saveData(data)
      return data
    }
  } catch (err) {
    console.warn('[storage] load failed, try backup', err)
  }

  const backup = readBackup()
  if (backup) {
    try {
      saveData(backup)
    } catch {
      /* ignore */
    }
    return backup
  }

  const data = buildDefaultData()
  saveData(data)
  return data
}

export function saveData(data: AppData): boolean {
  const json = JSON.stringify({
    roles: data.roles,
    weeklyTasks: data.weeklyTasks,
    dailyTasks: data.dailyTasks,
  })
  try {
    // 先写备份，主写入失败时还能救
    try {
      const prev = uni.getStorageSync(STORAGE_KEY)
      if (prev) uni.setStorageSync(BACKUP_KEY, prev)
    } catch {
      /* ignore backup fail */
    }
    uni.setStorageSync(STORAGE_KEY, json)
    return true
  } catch (err) {
    console.warn('[storage] save failed', err)
    return false
  }
}

export function resetToDefault(): AppData {
  const data = buildDefaultData()
  saveData(data)
  return data
}
