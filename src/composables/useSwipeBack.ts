import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

export function useSwipeBack() {
  const router = useRouter()
  let touchStartX = 0
  let touchStartY = 0
  let touchStartTime = 0
  let isSwiping = false

  function handleTouchStart(e: TouchEvent) {
    const touch = e.touches[0]
    if (!touch) return

    isSwiping = false
    touchStartX = touch.clientX
    touchStartY = touch.clientY
    touchStartTime = Date.now()
  }

  function handleTouchMove(e: TouchEvent) {
    if (isSwiping) return

    const touch = e.touches[0]
    if (!touch) return

    const deltaX = touch.clientX - touchStartX
    const deltaY = touch.clientY - touchStartY

    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10 && deltaX < 0) {
      isSwiping = true
    }
  }

  function handleTouchEnd(e: TouchEvent) {
    const touch = e.changedTouches[0]
    if (!touch) return
    
    const touchEndX = touch.clientX
    const touchEndY = touch.clientY
    const deltaX = touchEndX - touchStartX
    const deltaY = touchEndY - touchStartY
    const duration = Date.now() - touchStartTime
    
    const swipeThreshold = 80
    const maxVertical = 60
    
    if (duration < 500 && Math.abs(deltaX) > swipeThreshold && Math.abs(deltaY) < maxVertical) {
      if (deltaX < 0 && touchEndX < 60) {
        router.back()
      }
    }

    isSwiping = false
  }

  onMounted(() => {
    document.addEventListener('touchstart', handleTouchStart, { passive: true })
    document.addEventListener('touchmove', handleTouchMove, { passive: true })
    document.addEventListener('touchend', handleTouchEnd, { passive: true })
  })

  onUnmounted(() => {
    document.removeEventListener('touchstart', handleTouchStart)
    document.removeEventListener('touchmove', handleTouchMove)
    document.removeEventListener('touchend', handleTouchEnd)
  })
}