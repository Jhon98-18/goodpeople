<script setup lang="ts">
import { computed } from 'vue'
import {
  ANIMAL_REGISTRY,
  animalIconSrc,
  isAnimalType,
  type AnimalMood,
  type AnimalType,
} from '@/constants/animalIcons'

const props = withDefaults(
  defineProps<{
    animal?: string
    mood?: AnimalMood
    size?: 'sm' | 'md' | 'lg' | 'xl' | number
    variant?: 'stamp' | 'badge' | 'default' | 'pure'
  }>(),
  { animal: 'cat', mood: 'role', size: 'md', variant: 'stamp' }
)

const animalId = computed<AnimalType>(() =>
  props.animal && isAnimalType(props.animal) ? props.animal : 'cat'
)

const meta = computed(() => ANIMAL_REGISTRY[animalId.value])

const pixel = computed(() => {
  if (typeof props.size === 'number') return props.size
  return { sm: 36, md: 48, lg: 64, xl: 88 }[props.size] ?? 48
})

const src = computed(() => animalIconSrc(animalId.value, props.mood))

const figmaStamp = computed(() => {
  if (props.mood !== 'role') return null
  if (animalId.value === 'cat') {
    return {
      bg: '#FAEEE7',
      layers: [
        {
          src: '/static/illustrations/figma/personal-cat.svg',
          style: { left: '16.27%', top: '15.74%', width: '65.37%', height: '68.30%' },
        },
      ],
    }
  }
  if (animalId.value === 'elephant') {
    return {
      bg: '#EDF2E8',
      layers: [
        {
          src: '/static/illustrations/figma/adult-elephant.svg',
          style: { left: '15.87%', top: '25.78%', width: '54.59%', height: '46.41%' },
        },
        {
          src: '/static/illustrations/figma/elephant-calf.svg',
          style: { left: '51.21%', top: '51.66%', width: '33.32%', height: '23.50%' },
        },
      ],
    }
  }
  if (animalId.value === 'beaver') {
    return {
      bg: '#F5F0E4',
      layers: [
        {
          src: '/static/illustrations/figma/seated-bear.svg',
          style: { left: '19.69%', top: '16.95%', width: '60.54%', height: '65.80%' },
        },
        {
          src: '/static/illustrations/figma/open-notebook.svg',
          style: { left: '27.03%', top: '51.98%', width: '45.63%', height: '23.65%' },
        },
        {
          src: '/static/illustrations/figma/holding-paws.svg',
          style: { left: '22.81%', top: '55.57%', width: '54.38%', height: '8.19%' },
        },
      ],
    }
  }
  return null
})
</script>

<template>
  <view
    class="role-animal"
    :class="`role-animal--${variant}`"
    :style="{
      width: `${pixel * 2}rpx`,
      height: `${pixel * 2}rpx`,
      backgroundColor: figmaStamp
        ? figmaStamp.bg
        : variant === 'pure'
          ? 'transparent'
          : meta.bgLightColor,
    }"
  >
    <template v-if="figmaStamp">
      <image
        v-for="layer in figmaStamp.layers"
        :key="layer.src"
        class="role-animal__layer"
        :src="layer.src"
        :style="layer.style"
        mode="aspectFit"
      />
    </template>
    <image v-else class="role-animal__img" :src="src" mode="aspectFit" />
  </view>
</template>

<style scoped>
.role-animal {
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  box-sizing: border-box;
}

.role-animal--stamp {
  border-radius: 23.4%;
}

.role-animal--badge {
  border-radius: 50%;
}

.role-animal--default {
  border-radius: 16rpx;
}

.role-animal--pure {
  border-radius: 23.4%;
  padding: 0;
}

.role-animal__img {
  width: 100%;
  height: 100%;
}

.role-animal__layer {
  position: absolute;
}
</style>
