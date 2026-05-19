import { ref } from 'vue'

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void>
  threshold?: number
  maxPull?: number
  activationThreshold?: number
}

export function usePullToRefresh(options: UsePullToRefreshOptions) {
  const { onRefresh, threshold = 80, maxPull = 120, activationThreshold = 15 } = options

  const isPulling = ref(false)
  const pullDistance = ref(0)
  const isRefreshing = ref(false)
  const containerRef = ref<HTMLElement | null>(null)

  let startY = 0
  let startX = 0
  let isActivated = false

  const handleTouchStart = (e: TouchEvent) => {
    if (isRefreshing.value) return
    const touch = e.touches[0]
    if (!touch) return
    startY = touch.clientY
    startX = touch.clientX
    isActivated = false
    pullDistance.value = 0
    isPulling.value = false
  }

  const handleTouchMove = (e: TouchEvent) => {
    if (isRefreshing.value) return
    const touch = e.touches[0]
    if (!touch) return

    const scrollTop = containerRef.value?.scrollTop || 0
    if (scrollTop > 0) return

    const deltaY = touch.clientY - startY
    const deltaX = touch.clientX - startX

    if (deltaY <= 0) return

    if (Math.abs(deltaX) > Math.abs(deltaY)) return

    if (!isActivated) {
      if (deltaY >= activationThreshold) {
        isActivated = true
        isPulling.value = true
        pullDistance.value = Math.min((deltaY - activationThreshold) * 0.5, maxPull)
      }
      return
    }

    e.preventDefault()
    pullDistance.value = Math.min((touch.clientY - startY - activationThreshold) * 0.5, maxPull)
  }

  const handleTouchEnd = async () => {
    if (!isPulling.value) {
      isActivated = false
      return
    }

    isActivated = false

    if (pullDistance.value >= threshold) {
      isRefreshing.value = true
      pullDistance.value = 0
      isPulling.value = false

      try {
        await onRefresh()
      } finally {
        isRefreshing.value = false
      }
    } else {
      pullDistance.value = 0
      isPulling.value = false
    }
  }

  return {
    containerRef,
    isPulling,
    pullDistance,
    isRefreshing,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  }
}