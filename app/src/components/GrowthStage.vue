<!-- 成长阶段徽章：萌芽 / 抽枝 / 成树（统一植物隐喻） -->
<script setup lang="ts">
import { computed } from 'vue'
import type { GrowthStage } from '@/utils/growth'
import { GROWTH_LABEL } from '@/utils/growth'

const props = withDefaults(
  defineProps<{
    stage: GrowthStage
    size?: 'sm' | 'md' | 'lg'
    /** 是否显示阶段文案 */
    showLabel?: boolean
  }>(),
  { size: 'md', showLabel: false }
)

const label = computed(() => GROWTH_LABEL[props.stage])
</script>

<template>
  <view class="growth-stage" :class="[`growth-stage--${size}`, `growth-stage--${stage}`]">
    <view class="growth-stage__glyph" aria-hidden="true">
      <view class="growth-stage__soil" />
      <view class="growth-stage__stem" />
      <view class="growth-stage__leaf growth-stage__leaf--l" />
      <view class="growth-stage__leaf growth-stage__leaf--r" />
      <view v-if="stage === 'tree'" class="growth-stage__canopy" />
    </view>
    <text v-if="showLabel" class="growth-stage__label">{{ label }}</text>
  </view>
</template>

<style scoped>
.growth-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  flex-shrink: 0;
}

.growth-stage__glyph {
  position: relative;
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: 0 4rpx 16rpx rgba(44, 42, 38, 0.08);
}

.growth-stage--sm .growth-stage__glyph {
  width: 44rpx;
  height: 44rpx;
}

.growth-stage--lg .growth-stage__glyph {
  width: 88rpx;
  height: 88rpx;
}

.growth-stage__soil {
  position: absolute;
  left: 22%;
  right: 22%;
  bottom: 18%;
  height: 18%;
  border-radius: 50%;
  background: #c4a574;
  opacity: 0.55;
}

.growth-stage__stem {
  position: absolute;
  left: 50%;
  bottom: 28%;
  width: 4rpx;
  height: 28%;
  margin-left: -2rpx;
  border-radius: 4rpx;
  background: #6b8f71;
}

.growth-stage--seed .growth-stage__stem {
  height: 14%;
  opacity: 0.55;
}

.growth-stage--tree .growth-stage__stem {
  height: 36%;
}

.growth-stage__leaf {
  position: absolute;
  width: 18rpx;
  height: 12rpx;
  border-radius: 50% 0;
  background: #7a9b84;
  top: 32%;
}

.growth-stage__leaf--l {
  left: 28%;
  transform: rotate(-35deg);
}

.growth-stage__leaf--r {
  right: 28%;
  transform: rotate(95deg);
}

.growth-stage--seed .growth-stage__leaf--r {
  opacity: 0;
}

.growth-stage--seed .growth-stage__leaf--l {
  width: 14rpx;
  height: 10rpx;
  top: 42%;
  left: 36%;
}

.growth-stage--tree .growth-stage__leaf {
  opacity: 0;
}

.growth-stage__canopy {
  position: absolute;
  left: 22%;
  right: 22%;
  top: 18%;
  height: 36%;
  border-radius: 50%;
  background: #6b8f71;
  opacity: 0.9;
}

.growth-stage__label {
  font-size: 20rpx;
  font-weight: 500;
  color: var(--md-color-muted);
}

.growth-stage--sm .growth-stage__label {
  font-size: 18rpx;
}
</style>
