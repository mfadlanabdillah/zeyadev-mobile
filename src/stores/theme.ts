import { ref } from 'vue'
import { defineStore } from 'pinia'

type Theme = 'light' | 'dark' | 'system'

export const useThemeStore = defineStore('theme', () => {
  const preference = ref<Theme>((localStorage.getItem('app_theme') as Theme) || 'system')
  const systemPrefersDark = ref(false)

  const detectSystemPreference = () => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      systemPrefersDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches
    }
  }

  const isDark = () => {
    if (preference.value === 'dark') return true
    if (preference.value === 'light') return false
    return systemPrefersDark.value
  }

  const applyTheme = () => {
    const dark = isDark()
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    document.documentElement.classList.toggle('dark', dark)
  }

  const setTheme = (theme: Theme) => {
    preference.value = theme
    localStorage.setItem('app_theme', theme)
    applyTheme()
  }

  const toggle = () => {
    const next = preference.value === 'dark' ? 'light' : 
                 preference.value === 'light' ? 'dark' : 
                 isDark() ? 'light' : 'dark'
    setTheme(next)
  }

  const init = () => {
    detectSystemPreference()
    applyTheme()

    if (typeof window !== 'undefined' && window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        systemPrefersDark.value = e.matches
        if (preference.value === 'system') {
          applyTheme()
        }
      })
    }
  }

  return {
    preference,
    isDark,
    setTheme,
    toggle,
    init,
  }
})