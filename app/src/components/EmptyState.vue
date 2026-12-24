<!-- 空状态：透明线稿猫；inbox=嵌入收集箱绿底（无第二层卡） -->
<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    title: string
    hint?: string
    script?: string
    /** inbox：直接铺在收集箱绿底上，自身不再铺色 */
    variant?: 'card' | 'inbox'
    /** 插画路径；默认本周/角色沿用原线稿猫 */
    art?: string
  }>(),
  {
    hint: '',
    script: '',
    variant: 'card',
    art: '/static/illustrations/figma/sleeping-cat.svg',
  }
)

const isWideArt = computed(() => props.art.includes('today-empty-cat'))
</script>

<template>
  <view class="empty" :class="{ 'empty--inbox': variant === 'inbox' }">
    <image
      class="empty__art"
      :class="{ 'empty__art--wide': isWideArt }"
      :src="art"
      mode="aspectFit"
    />
    <text class="empty__title">{{ title }}</text>
    <text v-if="hint" class="empty__hint">{{ hint }}</text>
    <text v-else-if="script" class="empty__script">{{ script }}</text>
  </view>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  width: 100%;
  padding: 28rpx 24rpx 32rpx;
  box-sizing: border-box;
  border-radius: 36rpx;
  background: var(--wc-bg-sunken);
  overflow: hidden;
}

/* 单层：吃掉自己的底，只留插画+文案 */
.empty--inbox {
  background: transparent;
  border-radius: 0;
  padding: 20rpx 8rpx 28rpx;
}

.empty__art {
  width: 200rpx;
  height: 200rpx;
  flex-shrink: 0;
}

.empty--inbox .empty__art {
  width: 176rpx;
  height: 176rpx;
}

.empty__art--wide,
.empty--inbox .empty__art--wide {
  width: 240rpx;
  height: 160rpx;
}

.empty__title {
  font-size: 28rpx;
  font-weight: 500;
  line-height: 1.4;
  color: var(--wc-accent-brand-text);
  text-align: center;
}

.empty__hint {
  font-size: var(--md-type-body-small);
  font-weight: 400;
  line-height: 1.45;
  color: var(--wc-text-meta);
  text-align: center;
  margin-top: -4rpx;
}

.empty__script {
  font-family: var(--md-font-script);
  font-size: 36rpx;
  font-weight: 400;
  line-height: 1.2;
  color: var(--wc-text-meta);
  text-align: center;
  margin-top: -4rpx;
}
</style>
