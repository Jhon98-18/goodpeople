/** 角色成长阶段：种子 → 嫩芽 → 成树（非游戏化 Lv） */
export type GrowthStage = 'seed' | 'sprout' | 'tree'

export const GROWTH_LABEL: Record<GrowthStage, string> = {
  seed: '萌芽',
  sprout: '抽枝',
  tree: '成树',
}

export function resolveGrowthStage(opts: {
  hasGoal: boolean
  weeklyTotal: number
  weeklyDone: number
}): GrowthStage {
  const { hasGoal, weeklyTotal, weeklyDone } = opts
  if (!hasGoal && weeklyTotal === 0) return 'seed'
  if (weeklyTotal >= 3 && weeklyDone >= Math.ceil(weeklyTotal * 0.6)) return 'tree'
  if (hasGoal || weeklyTotal > 0) return 'sprout'
  return 'seed'
}

/** 0–1 进度：本周完成度；无任务时用目标有无给弱进度 */
export function growthProgress(opts: {
  hasGoal: boolean
  weeklyTotal: number
  weeklyDone: number
}): { value: number; label: string } {
  const { hasGoal, weeklyTotal, weeklyDone } = opts
  if (weeklyTotal > 0) {
    const value = weeklyDone / weeklyTotal
    return { value, label: `${weeklyDone}/${weeklyTotal}` }
  }
  if (hasGoal) return { value: 0.18, label: '目标已种下' }
  return { value: 0.06, label: '等待发芽' }
}
