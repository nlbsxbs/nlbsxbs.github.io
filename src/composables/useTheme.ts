import { ref } from 'vue'

export type Theme = 'light' | 'dark'

const theme = ref<Theme>('light')
let initialized = false

function applyTheme(next: Theme) {
  theme.value = next
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = next
  }
}

export function useTheme() {
  if (!initialized && typeof window !== 'undefined') {
    initialized = true
    const current = document.documentElement.dataset.theme
    theme.value = current === 'dark' ? 'dark' : 'light'

    // 用户没有手动选过主题时，跟随系统切换
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
      try {
        if (localStorage.getItem('theme')) return
      } catch {
        /* ignore */
      }
      applyTheme(event.matches ? 'dark' : 'light')
    })
  }

  function toggleTheme() {
    const next: Theme = theme.value === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    try {
      localStorage.setItem('theme', next)
    } catch {
      /* ignore */
    }
  }

  return { theme, toggleTheme }
}
