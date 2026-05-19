<script setup lang="ts">
import { useToastStore, type ToastType } from '../stores/toast'
import { useHaptics } from '../composables/useHaptics'

const toastStore = useToastStore()
const haptics = useHaptics()

const getIcon = (type: ToastType) => {
  const icons = {
    success: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
    error: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
    warning: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
    info: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  }
  return icons[type]
}

const getColorClass = (type: ToastType) => {
  const colors = {
    success: 'bg-success text-success-content',
    error: 'bg-error text-error-content',
    warning: 'bg-warning text-warning-content',
    info: 'bg-info text-info-content',
  }
  return colors[type]
}

const dismiss = (id: string) => {
  haptics.selection()
  toastStore.remove(id)
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed top-4 left-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none max-w-lg mx-auto">
      <TransitionGroup name="toast">
        <div
          v-for="toast in toastStore.toasts"
          :key="toast.id"
          class="pointer-events-auto"
        >
          <div
            class="alert shadow-lg rounded-2xl overflow-hidden"
            :class="getColorClass(toast.type)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="getIcon(toast.type)" />
            </svg>
            <span class="text-sm font-medium flex-1">{{ toast.message }}</span>
            <button
              class="btn btn-ghost btn-xs btn-circle"
              @click="dismiss(toast.id)"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active {
  transition: all 0.3s ease;
}

.toast-leave-active {
  transition: all 0.2s ease;
}

.toast-enter-from {
  opacity: 0;
  transform: translateY(-20px) scale(0.95);
}

.toast-leave-to {
  opacity: 0;
  transform: translateX(100px);
}

.toast-move {
  transition: transform 0.3s ease;
}
</style>