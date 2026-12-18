// 搜索弹层开关状态（独立的小模块，避免 App / Navbar 为了共享状态把 flexsearch 带进首屏包）
import { ref } from 'vue'

export const searchOpen = ref(false)

export function openSearch() {
  searchOpen.value = true
}

export function closeSearch() {
  searchOpen.value = false
}

export function toggleSearch() {
  searchOpen.value = !searchOpen.value
}
