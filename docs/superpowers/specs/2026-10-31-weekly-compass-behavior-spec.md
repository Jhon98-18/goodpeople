# 周罗盘 — 逻辑契约（Behavior Spec）

> 状态：ACTIVE  
> 用途：换皮 / AI 重做样式时的**不可破坏清单**。只锁业务行为与数据语义，不锁视觉。  
> 相关：产品定位见 `2026-07-01-weekly-compass-design.md`；视觉另开 visual spec。

---

## 1. 文档定位

| 是 | 不是 |
|----|------|
| 功能**行为规格** / Logic Contract | PRD、设计稿、操作手册 |
| 「做什么、规则是什么」 | 「长什么样、用什么字体」 |

**换皮原则：** 逻辑 = 产品契约；样式 = 可替换皮肤。

---

## 2. 产品一句话

基于《高效能人士的七个习惯》周罗盘方法的本地效率工具：按**角色**管本周要务，再排到**某天/某时段**执行。无后端，数据存本机。

---

## 3. 数据模型

### 3.1 Role（角色）

| 字段 | 含义 |
|------|------|
| `id` | 唯一 ID |
| `name` | 角色名（必与颜色双编码展示） |
| `goal` | 长期目标 |
| `sortOrder` | 排序 |
| `colorIndex` | `0–4` 色槽索引；**只存槽位，不存色值** |

### 3.2 WeeklyTask（本周要务）

| 字段 | 含义 |
|------|------|
| `id` | 唯一 ID |
| `roleId` | 所属角色 |
| `weekKey` | 所属周（周一为起始） |
| `title` | 标题 |
| `done` | 是否完成 |

### 3.3 DailyTask（当日任务）

| 字段 | 含义 |
|------|------|
| `id` | 唯一 ID |
| `roleId` | 角色（可空） |
| `date` | `YYYY-MM-DD` |
| `hour` | `8–20` 整点；**`null` = 收集箱（待分配）** |
| `title` | 标题 |
| `done` | 是否完成 |
| `weeklyTaskId` | 关联的周要务；无关联则为独立杂事 |

### 3.4 持久化

- 单一入口：`useStore` → 修改后 `persist()` → `uni.storage`
- 首次启动写入默认角色；旧数据无 `colorIndex` 时按顺序迁移

---

## 4. 页面职责（三 Tab）

### 4.1 本周要务

- 展示本周角色进度（罗盘/分组均可换皮，语义不变）
- 按角色列出本周要务；可显示已排期「周X」标签
- 勾选完成 → 触发庆祝（若返回 `done === true`）
- 长按拖到**某天** → 排期（见 §5.1）
- 长按拖到**角色组** → 改 `roleId`
- 「复制到下周」→ 拷贝该周周要务到目标周

### 4.2 今日要务

- 周历选日期
- **收集箱**：当日 `hour === null` 的任务
- **时段表**：`8:00–20:00` 整点格
- 长按拖：收集箱 ↔ 时段（改 `hour`；回收集箱则 `hour = null`）
- 勾选完成 → 同上庆祝规则

### 4.3 角色管理

- 增 / 删 / 改角色（名称、目标、色槽）
- 展示与角色关联的本周任务计数（展示形态可换）

---

## 5. 不可破坏的语义

### 5.1 排期（本周 → 某天）

```
周要务拖到某天
  → 新建一条关联的 DailyTask（weeklyTaskId = 该周要务）
  → 周要务本身保留、不搬家
  → 同天同要务重复排期 → 失败，提示用户
撤销排期
  → 删除该 DailyTask（用快照 restore 亦可）
```

进度统计以**周要务完成态**为主；排期只影响今日视图与日期标签。

### 5.2 今日拖拽

```
DailyTask 拖到时段 → 改 hour
DailyTask 拖回收集箱 → hour = null
放到无效区 → 提示「请拖到目标区域」；原地等价目标不重复写库
```

### 5.3 完成与庆祝

- `toggleWeeklyTask` / `toggleDailyTask` **返回新的 `done` 布尔值**
- 仅当变为完成时，页面用勾选框坐标触发庆祝
- 庆祝是应用内唯一「强装饰」反馈；其它界面保持安静（动效外观可换，触发时机不换）

### 5.4 撤销

- 用 `captureTasks()` / `restoreTasks(snap)` 深拷贝快照
- Toast 带「撤销」时恢复到操作前快照，**不要**另发明一套 undo 栈语义

### 5.5 角色色双编码

- 颜色永远伴随文字标签（色条 / 色点 + 角色名）
- 正文文字用墨色 token，**禁止**用角色色写正文

### 5.6 拖拽机制契约

- 长按约 280ms 进入拖拽 → 全局浮层 → 松手落点
- 投放区依赖模板固定 id：`slot-{hour}`、`slot-pending`、`slot-day-{index}`、`slot-role-{id}`
- 浮层状态与页面渲染解耦（避免拖动时整页重渲）

### 5.7 日期

- 周起始：**周一**
- `weekKey` / 周区间 / ISO 周数算法保持现有 `utils/date.ts` 约定

---

## 6. Store 能力清单（签名级契约）

换皮时**不要改方法语义**；UI 只调用这些能力：

| 方法 | 行为 |
|------|------|
| 角色 CRUD / 排序 | 维护角色列表与 `colorIndex` |
| 周要务 CRUD / `toggleWeeklyTask` | 按 `weekKey` 管理；toggle 返回 `done` |
| 日任务 CRUD / `toggleDailyTask` | 按 `date`+`hour`；toggle 返回 `done` |
| `addDailyFromWeekly(weekly, date, hour)` | 排期；重复则返回 `null` |
| `moveDailyTaskHour(id, hour)` | 改时段或回收集箱 |
| `updateWeeklyTaskRole(id, roleId)` | 改周要务归属 |
| `copyWeekTasks(from, to)` | 复制到下周 |
| `weekDayTags(weeklyTaskId, weekKey)` | 已排期「周X」标签 |
| `roleColorVar(roleId)` | 返回角色色 CSS 变量字符串 |
| `captureTasks` / `restoreTasks` | 撤销快照 |

---

## 7. 逻辑 vs 样式边界（给 AI）

| 可换（样式 / 视觉） | 别动（逻辑） |
|---------------------|--------------|
| 设计令牌、字体、圆角、阴影、插画、吉祥物 | `types`、`useStore`、`storage`、日期/时段工具 |
| 组件外观（卡片、罗盘长相、空态） | 排期语义、完成返回值、撤销快照 |
| 庆祝粒子/手绘观感 | 何时触发庆祝 |
| Tab / 导航栏皮肤 | 三页职责与路由结构 |
| 角色色具体色值 | `colorIndex` 槽位模型与双编码规则 |

**推荐提示词片段：**

> 保留 `docs/superpowers/specs/2026-10-31-weekly-compass-behavior-spec.md` 中的全部语义与 store 方法行为；只重做主题 token 与各页/组件样式及插画；禁止改 store 方法签名与拖拽投放语义。

---

## 8. 实现锚点（只读索引）

| 区域 | 路径 |
|------|------|
| 类型 | `app/src/types/index.ts` |
| Store | `app/src/composables/useStore.ts` |
| 存储 | `app/src/services/storage.ts` |
| 拖拽 | `app/src/composables/useTaskDrag.ts`、`useDragOverlay.ts` |
| 本周 / 今日 / 角色页 | `app/src/pages/week|today|roles/index.vue` |
| 共享任务卡 | `app/src/components/TaskCard.vue` |
| 主题令牌（可换皮） | `docs/design/tokens/tokens.source.json` → `app/src/styles/tokens.css` |

---

## 9. 变更规则

- 改本文件中的语义 → 先更新本文档，再改代码  
- 只改颜色/布局/插画 → **不必**改本文档  
- 若视觉规范与本契约冲突 → **以本契约为准**
