export function useHaptics() {
  const isSupported = 'vibrate' in navigator

  const trigger = (type: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' = 'medium') => {
    if (!isSupported) return

    const patterns: Record<typeof type, number | number[]> = {
      light: 10,
      medium: 25,
      heavy: 50,
      success: [20, 50, 20],
      warning: [30, 30, 30],
      error: [50, 100, 50],
    }

    navigator.vibrate(patterns[type])
  }

  const selection = () => trigger('light')
  const impact = () => trigger('medium')
  const notification = (type: 'success' | 'warning' | 'error' = 'success') => trigger(type)

  return { trigger, selection, impact, notification, isSupported }
}