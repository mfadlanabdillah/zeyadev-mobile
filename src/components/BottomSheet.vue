<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'

const props = defineProps<{
  show: boolean
  title?: string
  subtitle?: string
  closable?: boolean
  height?: 'auto' | 'half' | 'full'
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const isDragging = ref(false)
const startY = ref(0)
const currentY = ref(0)
const translateY = ref(0)

const maxHeight = props.height === 'full' ? '100vh' : props.height === 'half' ? '50vh' : 'auto'
const dragThreshold = 100

const handleClose = () => {
  emit('close')
}

const handleTouchStart = (e: TouchEvent) => {
  isDragging.value = true
  startY.value = e.touches[0]?.clientY ?? 0
}

const handleTouchMove = (e: TouchEvent) => {
  if (!isDragging.value) return
  const touch = e.touches[0]
  if (!touch) return
  currentY.value = touch.clientY
  const delta = currentY.value - startY.value
  if (delta > 0) {
    translateY.value = delta
  }
}

const handleTouchEnd = () => {
  if (!isDragging.value) return
  isDragging.value = false
  
  if (translateY.value > dragThreshold) {
    handleClose()
  }
  translateY.value = 0
}

watch(() => props.show, (newVal) => {
  if (newVal) {
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = ''
  }
})

onUnmounted(() => {
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="bottom-sheet">
      <div v-if="show" class="fixed inset-0 z-[70]">
        <div 
          class="absolute inset-0 bg-black/50 backdrop-blur-sm"
          @click="closable !== false && handleClose()"
        ></div>
        
        <div 
          class="absolute bottom-0 left-0 right-0 bg-base-100 rounded-t-3xl shadow-2xl"
          :style="{ 
            maxHeight: maxHeight,
            transform: `translateY(${translateY}px)`,
            transition: isDragging ? 'none' : 'transform 0.3s ease'
          }"
          @touchstart="handleTouchStart"
          @touchmove="handleTouchMove"
          @touchend="handleTouchEnd"
        >
          <div class="flex justify-center pt-3 pb-2">
            <div class="w-10 h-1 bg-base-300 rounded-full"></div>
          </div>

          <div v-if="title || subtitle" class="px-5 pb-3">
            <div v-if="title" class="flex items-center justify-between">
              <h3 class="text-lg font-bold text-base-content">{{ title }}</h3>
              <button v-if="closable !== false" class="btn btn-ghost btn-sm btn-circle" @click="handleClose">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p v-if="subtitle" class="text-sm text-base-content/60 mt-1">{{ subtitle }}</p>
          </div>

          <div class="px-5 pb-6 overflow-y-auto" :style="{ maxHeight: `calc(${maxHeight} - 100px)` }">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.bottom-sheet-enter-active,
.bottom-sheet-leave-active {
  transition: opacity 0.3s ease;
}

.bottom-sheet-enter-active > div:last-child,
.bottom-sheet-leave-active > div:last-child {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.bottom-sheet-enter-from,
.bottom-sheet-leave-to {
  opacity: 0;
}

.bottom-sheet-enter-from > div:last-child,
.bottom-sheet-leave-to > div:last-child {
  transform: translateY(100%);
}
</style>