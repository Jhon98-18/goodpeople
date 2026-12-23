import type { AnimalType } from '@/constants/animalIcons'

export type RoleStatus = 'active' | 'paused' | 'archived'

export interface DefaultRoleSeed {
  name: string
  goal: string
  sortOrder: number
  colorIndex: number
  avatarKey: AnimalType
}

/** 默认三身份：原则与角色一一对应，禁止串位 */
export const DEFAULT_ROLE_SEEDS: DefaultRoleSeed[] = [
  {
    name: '个人',
    goal: '每周至少3天的锻炼时间',
    sortOrder: 0,
    colorIndex: 0,
    avatarKey: 'cat',
  },
  {
    name: '家人',
    goal: '每周留出陪伴家人的时间',
    sortOrder: 1,
    colorIndex: 1,
    avatarKey: 'elephant',
  },
  {
    name: '员工',
    goal: '推进本周重点工作，并守住下班边界',
    sortOrder: 2,
    colorIndex: 2,
    avatarKey: 'beaver',
  },
]

/** 旧种子文案：仅在仍等于这些值时迁移，用户改过的寄语不动 */
export const LEGACY_ROLE_GOALS: Record<string, string[]> = {
  个人: [''],
  家人: ['', '对每周的规划重新调整至少一次', '把自己也放进计划里'],
  员工: ['', '把自己也放进计划里', '对每周的规划重新调整至少一次'],
}

export const SUGGESTED_ROLE_MAX = 5

export function seedGoalForName(name: string): string {
  return DEFAULT_ROLE_SEEDS.find((s) => s.name === name)?.goal ?? ''
}

export function shouldRepairSeedGoal(name: string, goal: string): boolean {
  const legacy = LEGACY_ROLE_GOALS[name]
  if (!legacy) return false
  return legacy.includes(goal.trim())
}
