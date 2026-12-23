/**
 * 周罗盘小动物图标 — 来自 Stitch「Weekly Compass Techo Theme」
 * 源：Downloads/stitch_weekly_compass_techo_theme + _9.md 规范
 */

export type AnimalType = 'cat' | 'beaver' | 'elephant' | 'rabbit' | 'squirrel'
export type AnimalMood = 'role' | 'done' | 'sleep'

export interface AnimalMeta {
  id: AnimalType
  name: string
  defaultRole: string
  defaultRoleKey: string
  accentColor: string
  bgLightColor: string
  description: string
}

/** 角色默认动物（语义优先；自定义角色可随机） */
export const ANIMAL_REGISTRY: Record<AnimalType, AnimalMeta> = {
  cat: {
    id: 'cat',
    name: '治愈小猫',
    defaultRole: '自我照顾',
    defaultRoleKey: 'self_care',
    accentColor: '#D89A84',
    bgLightColor: '#FFF1ED',
    description: '闭眼抱着爱心，享受独处的平和与自洽',
  },
  beaver: {
    id: 'beaver',
    name: '专注海狸',
    defaultRole: '认真工作',
    defaultRoleKey: 'work',
    accentColor: '#8A9A7B',
    bgLightColor: '#F2F6EF',
    description: '戴眼镜伏案，双手握铅笔与手账本',
  },
  elephant: {
    id: 'elephant',
    name: '温情小象',
    defaultRole: '家人陪伴',
    defaultRoleKey: 'family',
    accentColor: '#A8C18F',
    bgLightColor: '#F4F8F1',
    description: '大象依偎抚慰小象，亲昵守护',
  },
  rabbit: {
    id: 'rabbit',
    name: '活力小兔',
    defaultRole: '健康生活',
    defaultRoleKey: 'health',
    accentColor: '#E8A593',
    bgLightColor: '#FDF3F0',
    description: '伸展身体抱着胡萝卜，元气满满',
  },
  squirrel: {
    id: 'squirrel',
    name: '笃定松鼠',
    defaultRole: '慢慢成长',
    defaultRoleKey: 'growth',
    accentColor: '#D9B36F',
    bgLightColor: '#FBF6EC',
    description: '蓬松大尾巴环抱，悉心呵护生机萌芽',
  },
}

export const DEFAULT_ROLE_ANIMAL_MAP: Record<string, AnimalType> = {
  self_care: 'cat',
  work: 'beaver',
  family: 'elephant',
  health: 'rabbit',
  growth: 'squirrel',
  // 中文默认角色名粗匹配
  个人: 'cat',
  自我照顾: 'cat',
  员工: 'beaver',
  认真工作: 'beaver',
  工作: 'beaver',
  家人: 'elephant',
  家人陪伴: 'elephant',
  健康: 'rabbit',
  健康生活: 'rabbit',
  成长: 'squirrel',
  慢慢成长: 'squirrel',
}

const ANIMAL_SRC: Record<AnimalType, Record<AnimalMood, string>> = {
  cat: {
    role: '/static/illustrations/figma/role-personal.png',
    done: '/static/illustrations/animals/cat-done.png',
    sleep: '/static/illustrations/animals/cat-sleep.png',
  },
  beaver: {
    role: '/static/illustrations/figma/role-work.png',
    done: '/static/illustrations/animals/beaver-done.png',
    sleep: '/static/illustrations/animals/beaver-sleep.png',
  },
  elephant: {
    role: '/static/illustrations/figma/role-family.png',
    done: '/static/illustrations/animals/elephant-done.png',
    sleep: '/static/illustrations/animals/elephant-sleep.png',
  },
  rabbit: {
    role: '/static/illustrations/animals/rabbit-role.png',
    done: '/static/illustrations/animals/rabbit-done.png',
    sleep: '/static/illustrations/animals/rabbit-sleep.png',
  },
  squirrel: {
    role: '/static/illustrations/animals/squirrel-role.png',
    done: '/static/illustrations/animals/squirrel-done.png',
    sleep: '/static/illustrations/animals/squirrel-sleep.png',
  },
}

export const ALL_ANIMALS = Object.keys(ANIMAL_REGISTRY) as AnimalType[]

export function animalIconSrc(animal: AnimalType, mood: AnimalMood = 'role'): string {
  return ANIMAL_SRC[animal]?.[mood] ?? ANIMAL_SRC.cat.role
}

const NAME_HINTS: [RegExp, AnimalType][] = [
  [/自我照顾|照顾自己|个人|休息|疗愈/, 'cat'],
  [/工作|员工|职业|办公|事业/, 'beaver'],
  [/家人|家庭|亲情|陪伴|孩子|父母/, 'elephant'],
  [/健康|运动|锻炼|身体|饮食/, 'rabbit'],
  [/成长|学习|精进|读书|技能/, 'squirrel'],
]

/** 按角色名猜动物；未知则随机（可传入已占用集合避免撞车） */
export function pickAnimalForRole(
  roleName: string,
  used: Iterable<AnimalType> = []
): AnimalType {
  const key = roleName.trim()
  const exact = DEFAULT_ROLE_ANIMAL_MAP[key]
  if (exact) return exact

  for (const [re, animal] of NAME_HINTS) {
    if (re.test(key)) return animal
  }

  const usedSet = new Set(used)
  const free = ALL_ANIMALS.filter((a) => !usedSet.has(a))
  const pool = free.length ? free : ALL_ANIMALS
  return pool[Math.floor(Math.random() * pool.length)]!
}

export function isAnimalType(v: string): v is AnimalType {
  return v in ANIMAL_REGISTRY
}
