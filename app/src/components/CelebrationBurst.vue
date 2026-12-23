<script setup lang="ts">
import { computed } from 'vue'
import { activeBursts } from '@/composables/useCelebration'

const bursts = computed(() =>
  activeBursts.value.map((b) => ({
    id: b.id,
    x: `${b.x}px`,
    y: `${b.y}px`,
    particles: b.particles.map((p, i) => ({
      key: `${b.id}-${i}`,
      dx: `${p.dx}px`,
      dy: `${p.dy}px`,
      color: p.color,
      delay: `${p.delay}ms`,
    })),
  }))
)
</script>

<template>
  <view class="burst-host">
    <view
      v-for="b in bursts"
      :key="b.id"
      class="burst-host__burst"
      :style="{ left: b.x, top: b.y }"
    >
      <view
        v-for="p in b.particles"
        :key="p.key"
        class="burst-host__particle"
        :style="{
          background: p.color,
          animationDelay: p.delay,
          '--dx': p.dx,
          '--dy': p.dy,
        }"
      />
    </view>
  </view>
</template>

<style scoped>
.burst-host {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 99980;
  pointer-events: none;
}

.burst-host__burst {
  position: absolute;
}

.burst-host__particle {
  position: absolute;
  width: 14rpx;
  height: 14rpx;
  margin: -7rpx 0 0 -7rpx;
  border-radius: 50%;
  animation: burst-move var(--md-duration-burst) var(--md-ease-burst) forwards;
}

@keyframes burst-move {
  from {
    transform: translate(0, 0) scale(1);
    opacity: 1;
  }
  to {
    transform: translate(var(--dx), var(--dy)) scale(0.15);
    opacity: 0;
  }
}
</style>
