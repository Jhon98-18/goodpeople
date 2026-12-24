<script setup lang="ts">
import { ref, computed } from 'vue'
import Icon from '@/components/Icon.vue'
import EmptyState from '@/components/EmptyState.vue'
import BottomSheet from '@/components/BottomSheet.vue'
import OptionSheet from '@/components/OptionSheet.vue'
import ConfirmSheet from '@/components/ConfirmSheet.vue'
import RoleAnimalIcon from '@/components/RoleAnimalIcon.vue'
import { useStore } from '@/composables/useStore'
import { usePageHeight } from '@/composables/usePageHeight'
import ToastHost from '@/components/ToastHost.vue'
import { showToast } from '@/composables/useToast'
import { getWeekKey, parseDate } from '@/utils/date'
import { DEFAULT_ROLE_SEEDS, SUGGESTED_ROLE_MAX } from '@/constants/defaultRoles'
import type { Role } from '@/types'

const store = useStore()
const { pageHeight } = usePageHeight()
const editingId = ref<string | null>(null)
const editName = ref('')
const editGoal = ref('')
const newName = ref('')
const newGoal = ref('')
const addFormOpen = ref(false)
const showArchived = ref(false)
const moreRole = ref<Role | null>(null)
const deleteRole = ref<Role | null>(null)

const hasRoles = computed(() => store.sortedRoles.value.length > 0)
const showAddForm = computed(() => addFormOpen.value)

const focusWeekKey = computed(() => getWeekKey(parseDate(store.focusDate.value)))

const weekTaskSum = computed(() => store.weekProgress(focusWeekKey.value))

function weeklyStats(roleId: string) {
  return store.weekProgress(focusWeekKey.value, roleId)
}

function startEdit(id: string, name: string, goal: string) {
  editingId.value = id
  editName.value = name
  editGoal.value = goal
}

function saveEdit() {
  if (!editingId.value) return
  if (!editName.value.trim()) {
    showToast('角色名不能为空')
    return
  }
  store.updateRole(editingId.value, { name: editName.value, goal: editGoal.value })
  editingId.value = null
}

function cancelEdit() {
  editingId.value = null
}

function addRole() {
  if (!newName.value.trim()) {
    showToast('请输入角色名')
    return
  }
  if (store.sortedRoles.value.length >= SUGGESTED_ROLE_MAX) {
    showToast('角色多了会分散注意力，五个以内刚好')
  }
  store.addRole(newName.value, newGoal.value)
  newName.value = ''
  newGoal.value = ''
  addFormOpen.value = false
  showToast('已添加角色')
}

function cancelAdd() {
  addFormOpen.value = false
  newName.value = ''
  newGoal.value = ''
}

function applyTemplate(name: string, goal: string) {
  if (store.state.roles.some((r) => r.name === name && r.status !== 'archived')) {
    showToast('这个角色已经在了')
    return
  }
  store.addRole(name, goal)
  showToast(`已加上「${name}」`)
}

const moreOptions = computed(() => {
  const role = moreRole.value
  if (!role) return []
  return [role.status === 'paused' ? '重新启用' : '停用', '归档', '删除']
})

const deleteContent = computed(() => {
  const role = deleteRole.value
  if (!role) return ''
  const impact = store.roleImpact(role.id)
  return impact.total
    ? `删除「${role.name}」会同时去掉 ${impact.weekly} 件本周要务、${impact.daily} 件今日事项。`
    : `确定删除「${role.name}」吗？目前没有关联要务。`
})

function openMore(role: Role) {
  moreRole.value = role
}

function closeMore() {
  moreRole.value = null
}

function onMoreSelect(index: number) {
  const role = moreRole.value
  moreRole.value = null
  if (!role) return
  if (index === 0) {
    store.setRoleStatus(role.id, role.status === 'paused' ? 'active' : 'paused')
    showToast(role.status === 'paused' ? '已重新启用' : '已停用，本周先不出现')
  } else if (index === 1) {
    const snap = store.captureApp()
    store.setRoleStatus(role.id, 'archived')
    showToast('已归档', {
      actionText: '撤销',
      duration: 5000,
      onAction: () => store.restoreApp(snap),
    })
  } else if (index === 2) {
    deleteRole.value = role
  }
}

function closeDelete() {
  deleteRole.value = null
}

function confirmDelete() {
  const role = deleteRole.value
  deleteRole.value = null
  if (!role) return
  const snap = store.captureApp()
  store.deleteRole(role.id)
  showToast('已删除角色', {
    actionText: '撤销',
    duration: 5000,
    onAction: () => store.restoreApp(snap),
  })
}

function restoreArchived(id: string) {
  store.setRoleStatus(id, 'active')
  showToast('已恢复角色')
}

function goalText(role: Role) {
  return role.goal?.trim() || '写下这个角色想守住的一件事'
}
</script>

<template>
  <view class="page-root" :style="{ height: `${pageHeight}px` }">
  <scroll-view scroll-y class="page-scroll" :show-scrollbar="false">
  <view class="page wc-page-inset">
    <view class="page__header wc-page-header">
      <view class="page__title-row">
        <view>
          <text class="page__script wc-script">All the sides of me</text>
          <text class="page__title wc-page-title">角色管理</text>
        </view>
      </view>
      <text class="page__hint wc-page-hint">生活不止一种身份，每一面都值得被照顾。</text>
      <view v-if="hasRoles" class="page__summary">
        <view>
          <text class="page__summary-title">我的 {{ store.sortedRoles.value.length }} 个角色</text>
          <text class="page__summary-sub">
            {{ weekTaskSum.total ? `本周 ${weekTaskSum.total} 件要务，已完成 ${weekTaskSum.done} 件` : '本周还没有要务，先去写一件' }}
          </text>
        </view>
        <view class="page__add-pill" @tap="addFormOpen = true">
          <text>＋ 添加角色</text>
        </view>
      </view>
    </view>

    <view
      v-for="role in store.sortedRoles.value"
      :key="role.id"
      class="role-swipe"
    >
    <view
      class="role-card"
      :class="{ 'role-card--paused': role.status === 'paused' }"
      :style="{
        '--role-color': store.roleColorVar(role.id),
      }"
    >
      <template v-if="editingId === role.id">
        <input v-model="editName" class="input m3-input" placeholder="角色名称" />
        <textarea
          v-model="editGoal"
          class="textarea m3-textarea"
          placeholder="这个角色想守住的原则"
          :maxlength="200"
        />
        <view class="btn-row">
          <text class="m3-btn-filled" @tap="saveEdit">保存</text>
          <text class="m3-btn-outline" @tap="cancelEdit">取消</text>
        </view>
      </template>
      <template v-else>
        <view class="role-card__row">
          <RoleAnimalIcon
            class="role-card__avatar"
            :animal="role.avatarKey"
            mood="role"
            size="lg"
            variant="pure"
          />
          <view class="role-card__identity">
            <view class="role-card__name-row">
              <view class="role-card__dot" />
              <text class="role-card__name wc-role-name">{{ role.name }}</text>
              <text v-if="role.status === 'paused'" class="role-card__badge">已停用</text>
              <view class="role-card__actions">
                <text class="role-card__btn" @tap="startEdit(role.id, role.name, role.goal)">编辑</text>
                <view class="role-card__more" @tap="openMore(role)">
                  <Icon name="more" :size="32" />
                </view>
              </view>
            </view>
            <text class="role-card__goal">{{ goalText(role) }}</text>
          </view>
        </view>
        <text class="role-card__meta">
          计划 {{ weeklyStats(role.id).total }} · 完成 {{ weeklyStats(role.id).done }} · 已排时段 {{ store.roleScheduledCount(role.id, focusWeekKey) }}
        </text>
      </template>
    </view>
    </view>

    <EmptyState
      v-if="!hasRoles"
      class="roles-empty"
      title="还没有角色，可以从下面的模板开始"
      hint="点一个模板，或自己写一个角色"
    />
    <view v-if="!hasRoles" class="roles-empty__cta m3-btn-filled" @tap="addFormOpen = true">
      <text>自己添加角色</text>
    </view>

    <view v-if="!hasRoles || store.sortedRoles.value.length < 3" class="templates">
      <text class="templates__title">温和建议，不会覆盖已有角色</text>
      <view
        v-for="seed in DEFAULT_ROLE_SEEDS"
        :key="seed.name"
        class="templates__row"
        @tap="applyTemplate(seed.name, seed.goal)"
      >
        <text class="templates__name">{{ seed.name }}</text>
        <text class="templates__goal">{{ seed.goal }}</text>
      </view>
    </view>

    <view v-if="store.sortedRoles.value.length >= SUGGESTED_ROLE_MAX" class="role-limit">
      <text>角色建议不超过 {{ SUGGESTED_ROLE_MAX }} 个，仍可继续添加。</text>
    </view>

    <BottomSheet :open="showAddForm" title="添加角色" @close="cancelAdd">
      <input v-model="newName" class="input m3-input" placeholder="如：自我照顾、认真工作" />
      <textarea
        v-model="newGoal"
        class="textarea m3-textarea"
        placeholder="这个角色想守住的原则（可选）"
        :maxlength="200"
      />
      <view class="btn-row">
        <text class="m3-btn-filled" @tap="addRole">添加</text>
        <text class="m3-btn-outline" @tap="cancelAdd">取消</text>
      </view>
    </BottomSheet>

    <OptionSheet
      :open="!!moreRole"
      title="角色操作"
      :options="moreOptions"
      :danger-index="2"
      @close="closeMore"
      @select="onMoreSelect"
    />
    <ConfirmSheet
      :open="!!deleteRole"
      title="删除角色"
      :content="deleteContent"
      confirm-text="删除"
      danger
      @close="closeDelete"
      @confirm="confirmDelete"
    />

    <view v-if="store.archivedRoles.value.length" class="archived">
      <text class="archived__toggle" @tap="showArchived = !showArchived">
        {{ showArchived ? '收起已归档' : `已归档 ${store.archivedRoles.value.length}` }}
      </text>
      <view v-if="showArchived">
        <view
          v-for="role in store.archivedRoles.value"
          :key="role.id"
          class="archived__row"
        >
          <text>{{ role.name }}</text>
          <text class="archived__restore" @tap="restoreArchived(role.id)">恢复</text>
        </view>
      </view>
    </view>

  </view>
  </scroll-view>
    <ToastHost />
  </view>
</template>

<style scoped>
.page__title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16rpx;
}

.page__summary {
  margin-top: 24rpx;
  padding: 24rpx 28rpx;
  border-radius: 28rpx;
  background: var(--bg-sage);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.page__summary-title {
  display: block;
  font-size: var(--md-type-title-medium);
  font-weight: 600;
  color: var(--md-color-on-surface);
}

.page__summary-sub {
  display: block;
  margin-top: 6rpx;
  font-size: var(--md-type-body-small);
  color: var(--text-secondary);
}

.page__add-pill {
  flex-shrink: 0;
  min-height: var(--md-touch-min);
  padding: 0 24rpx;
  display: inline-flex;
  align-items: center;
  border-radius: 999rpx;
  background: var(--md-color-primary);
  color: var(--md-color-on-primary);
  font-size: var(--md-type-label-large);
  font-weight: 500;
}

.page__add-pill text {
  color: inherit;
  font-size: inherit;
  font-weight: inherit;
}

.role-swipe {
  display: block;
  margin-bottom: var(--md-spacing-lg);
}

.role-card {
  position: relative;
  overflow: hidden;
  background: var(--bg-surface);
  border: 1rpx solid var(--border-hairline);
  border-radius: 32rpx;
  padding: 28rpx 24rpx;
}

.role-card--paused {
  opacity: 0.78;
}

.role-card__row {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 20rpx;
}

.role-card__avatar {
  flex-shrink: 0;
}

.role-card__identity {
  flex: 1;
  min-width: 0;
}

.role-card__name-row {
  display: flex;
  align-items: center;
  gap: 10rpx;
  min-width: 0;
}

.role-card__name {
  flex: 1;
  min-width: 0;
}

.role-card__dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: var(--role-color, var(--md-color-primary));
}

.role-card__name {
  color: var(--md-color-on-surface);
}

.role-card__badge {
  font-size: var(--md-type-label-small);
  color: var(--text-secondary);
}

.role-card__goal {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  line-height: 1.45;
  color: var(--text-primary);
  word-break: break-word;
}

.role-card__meta {
  display: block;
  margin-top: 12rpx;
  font-size: var(--md-type-body-small);
  line-height: 1.4;
  color: var(--text-secondary);
  white-space: normal;
  font-family: var(--md-font-num);
  font-variant-numeric: tabular-nums;
}

.role-card__actions {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8rpx;
  flex-shrink: 0;
  margin-left: auto;
}

.role-card__btn {
  min-width: 88rpx;
  min-height: var(--md-touch-min);
  text-align: center;
  padding: 0 18rpx;
  border-radius: 999rpx;
  border: 1rpx solid var(--md-color-outline);
  background: var(--bg-surface);
  color: var(--md-color-script);
  font-size: var(--md-type-body-small);
  line-height: var(--md-touch-min);
}

.role-card__more {
  width: var(--md-touch-min);
  height: var(--md-touch-min);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
}

.roles-empty {
  margin-bottom: var(--md-spacing-lg);
}

.roles-empty__cta {
  margin: 0 auto var(--md-spacing-lg);
}

.templates {
  margin-bottom: var(--md-spacing-lg);
  padding: 24rpx;
  border-radius: 28rpx;
  background: var(--md-color-surface-variant);
}

.templates__title {
  display: block;
  margin-bottom: 12rpx;
  font-size: var(--md-type-body-small);
  color: var(--text-secondary);
}

.templates__row {
  min-height: var(--md-touch-min);
  padding: 14rpx 0;
  box-sizing: border-box;
}

.templates__name {
  display: block;
  font-size: 28rpx;
  color: var(--text-primary);
}

.templates__goal {
  display: block;
  margin-top: 4rpx;
  font-size: var(--md-type-body-small);
  color: var(--text-secondary);
}

.role-limit {
  margin-bottom: 20rpx;
  font-size: var(--md-type-body-small);
  color: var(--text-secondary);
}

.input,
.textarea {
  margin-bottom: var(--md-spacing-md);
}

.btn-row {
  display: flex;
  gap: var(--md-spacing-sm);
  align-items: center;
}

.add-card__submit {
  min-width: var(--md-touch-min-sm);
}

.archived {
  margin-top: 12rpx;
}

.archived__toggle,
.archived__restore {
  min-height: var(--md-touch-min);
  display: inline-flex;
  align-items: center;
  font-size: var(--md-type-body-small);
  color: var(--md-color-script);
}

.archived__row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: var(--md-touch-min);
  padding: 8rpx 0;
  color: var(--text-secondary);
  font-size: var(--md-type-body-medium);
}
</style>
