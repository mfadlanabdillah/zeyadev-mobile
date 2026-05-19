<script setup lang="ts">
const triggerHaptic = (type: 'light' | 'medium' | 'heavy' = 'medium') => {
  if ('vibrate' in navigator) {
    const duration = type === 'light' ? 10 : type === 'medium' ? 25 : 50
    navigator.vibrate(duration)
  }
}

defineExpose({ triggerHaptic })
</script>

<template>
  <button
    v-bind="$attrs"
    class="haptic-trigger"
    @click="triggerHaptic()"
  >
    <slot />
  </button>
</template>

<style scoped>
.haptic-trigger {
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
</style>