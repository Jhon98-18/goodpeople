export type RoleStatus = 'active' | 'paused' | 'archived'

export interface Role {
  id: string
  name: string
  goal: string
  sortOrder: number
  /** 分类色板索引 0-4，映射 CSS 令牌 --md-role-{i}，由存储层自动分配 */
  colorIndex: number
  /** 小动物头像：cat | beaver | elephant | rabbit | squirrel */
  avatarKey: string
  /** 启用 / 停用 / 归档。旧数据缺省视为 active */
  status: RoleStatus
}

export interface WeeklyTask {
  id: string
  roleId: string
  weekKey: string
  title: string
  done: boolean
}

export interface DailyTask {
  id: string
  roleId: string | null
  date: string
  /** 8–20 整点时段，null 表示未排期 */
  hour: number | null
  /** 占用小时数，默认 1；跨小时块合并显示 */
  span: number
  title: string
  done: boolean
  weeklyTaskId: string | null
}

export interface AppData {
  roles: Role[]
  weeklyTasks: WeeklyTask[]
  dailyTasks: DailyTask[]
}
