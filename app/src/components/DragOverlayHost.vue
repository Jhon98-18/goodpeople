<template>
  <DragGhost
    :visible="dragOverlayVisible"
    :title="dragOverlayTitle"
    :x="dragOverlayX"
    :y="dragOverlayY"
    :weekly="dragOverlayWeekly"
  />
</template>

<script setup lang="ts">
import DragGhost from '@/components/DragGhost.vue'
import {
  dragOverlayVisible,
  dragOverlayX,
  dragOverlayY,
  dragOverlayTitle,
  dragOverlayWeekly,
} from '@/composables/useDragOverlay'
</script>
