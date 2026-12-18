<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { site } from '@/config/site'
import { useTheme } from '@/composables/useTheme'
import { openSearch } from '@/composables/useSearchState'
import AppIcon from './AppIcon.vue'

const { theme, toggleTheme } = useTheme()
const route = useRoute()

const drawerOpen = ref(false)
const drawerRef = ref<HTMLElement | null>(null)
const burgerRef = ref<HTMLButtonElement | null>(null)
const closeRef = ref<HTMLButtonElement | null>(null)
let previousOverflow = ''
let desktopQuery: MediaQueryList | null = null

function lockScroll() {
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
}

function unlockScroll() {
  document.body.style.overflow = previousOverflow
  previousOverflow = ''
}

function openDrawer() {
  if (drawerOpen.value) return
  drawerOpen.value = true
  lockScroll()
  nextTick(() => closeRef.value?.focus())
}

function closeDrawer(restoreFocus = true) {
  if (!drawerOpen.value) return
  drawerOpen.value = false
  unlockScroll()
  if (restoreFocus) nextTick(() => burgerRef.value?.focus())
}

function toggleDrawer() {
  if (drawerOpen.value) closeDrawer()
  else openDrawer()
}

function openSearchFromDrawer() {
  closeDrawer(false)
  openSearch()
}

function focusableItems(): HTMLElement[] {
  const root = drawerRef.value
  if (!root) return []
  return Array.from(
    root.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
  ).filter((el) => el.offsetParent !== null)
}

function onDocumentKeydown(event: KeyboardEvent) {
  if (!drawerOpen.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeDrawer()
    return
  }
  if (event.key !== 'Tab') return
  const items = focusableItems()
  if (!items.length) return
  const first = items[0]
  const last = items[items.length - 1]
  const active = document.activeElement
  const inside = drawerRef.value?.contains(active) ?? false
  if (event.shiftKey) {
    if (active === first || !inside) {
      event.preventDefault()
      last.focus()
    }
  } else if (active === last || !inside) {
    event.preventDefault()
    first.focus()
  }
}

function onDesktopChange(event: MediaQueryListEvent) {
  if (event.matches) closeDrawer(false)
}

// 点击抽屉内导航后关闭；路由变化时（含前进后退）也关闭
watch(
  () => route.fullPath,
  () => closeDrawer(false),
)

onMounted(() => {
  document.addEventListener('keydown', onDocumentKeydown)
  desktopQuery = window.matchMedia('(min-width: 769px)')
  desktopQuery.addEventListener('change', onDesktopChange)
  if (desktopQuery.matches) closeDrawer(false)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onDocumentKeydown)
  desktopQuery?.removeEventListener('change', onDesktopChange)
  if (drawerOpen.value) unlockScroll()
})
</script>

<template>
  <header class="navbar">
    <div class="container navbar-inner">
      <RouterLink to="/" class="navbar-brand">{{ site.name }}</RouterLink>

      <nav class="navbar-menu" aria-label="主导航">
        <RouterLink
          v-for="item in site.nav"
          :key="item.to"
          :to="item.to"
          class="navbar-item"
          :active-class="item.to === '/' ? '' : 'is-active'"
          :exact-active-class="item.to === '/' ? 'is-active' : ''"
        >
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="navbar-actions">
        <a
          class="navbar-icon"
          :href="site.github"
          target="_blank"
          rel="noopener"
          aria-label="GitHub"
          title="GitHub"
        >
          <AppIcon name="github" />
        </a>
        <button
          class="navbar-icon"
          type="button"
          aria-label="搜索"
          aria-keyshortcuts="Control+K Meta+K /"
          title="搜索（Ctrl/⌘ + K 或 /）"
          @click="openSearch"
        >
          <AppIcon name="search" />
        </button>
        <button
          class="navbar-icon theme-toggle"
          type="button"
          :aria-label="theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'"
          :title="theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'"
          @click="toggleTheme"
        >
          <AppIcon name="moon" class="icon-moon" />
          <AppIcon name="sun" class="icon-sun" />
        </button>
        <button
          ref="burgerRef"
          class="navbar-icon navbar-burger"
          type="button"
          :aria-label="drawerOpen ? '关闭导航菜单' : '打开导航菜单'"
          aria-controls="mobile-nav-drawer"
          :aria-expanded="drawerOpen ? 'true' : 'false'"
          @click="toggleDrawer"
        >
          <AppIcon name="menu" />
        </button>
      </div>
    </div>
  </header>

  <Teleport to="body">
    <Transition name="drawer-fade">
      <div
        v-if="drawerOpen"
        class="drawer-overlay"
        aria-hidden="true"
        @click="closeDrawer()"
      ></div>
    </Transition>

    <Transition name="drawer-slide">
      <aside
        v-if="drawerOpen"
        id="mobile-nav-drawer"
        ref="drawerRef"
        class="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-label="站点导航"
      >
        <div class="drawer-head">
          <RouterLink to="/" class="drawer-brand" @click="closeDrawer(false)">
            {{ site.name }}
          </RouterLink>
          <button
            ref="closeRef"
            class="drawer-close"
            type="button"
            aria-label="关闭导航菜单"
            @click="closeDrawer()"
          >
            <AppIcon name="close" />
          </button>
        </div>

        <button class="drawer-search" type="button" @click="openSearchFromDrawer">
          <AppIcon name="search" />
          <span>搜索文章</span>
          <kbd class="drawer-kbd">/</kbd>
        </button>

        <nav class="drawer-nav" aria-label="移动端主导航">
          <RouterLink
            v-for="item in site.nav"
            :key="item.to"
            :to="item.to"
            class="drawer-item"
            :active-class="item.to === '/' ? '' : 'is-active'"
            :exact-active-class="item.to === '/' ? 'is-active' : ''"
            @click="closeDrawer(false)"
          >
            <span>{{ item.label }}</span>
            <AppIcon name="chevron-right" class="drawer-arrow" />
          </RouterLink>
        </nav>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.navbar {
  position: sticky;
  top: 0;
  z-index: 50;
  height: 52px;
  background: var(--navbar-bg);
  box-shadow: var(--shadow-nav);
  transition: background-color 0.2s ease;
}

.navbar-inner {
  display: flex;
  gap: 8px;
  align-items: center;
  height: 52px;
}

.navbar-brand {
  margin-right: 12px;
  color: var(--muted);
  font-size: 1.0625rem;
  font-weight: 400;
  line-height: 52px;
  transition: color 0.15s ease;
}

.navbar-brand:hover {
  color: var(--brand);
}

.navbar-menu {
  display: flex;
  align-items: center;
  height: 52px;
}

.navbar-item {
  display: inline-flex;
  align-items: center;
  height: 52px;
  padding: 0 12px;
  color: var(--text);
  font-size: 13.5px;
  transition: color 0.15s ease;
}

.navbar-item:hover {
  color: var(--brand);
}

.navbar-item.is-active {
  color: var(--brand);
  font-weight: 500;
}

.navbar-actions {
  display: flex;
  gap: 2px;
  align-items: center;
  margin-left: auto;
}

.navbar-icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius);
  color: var(--text);
  font-size: 16px;
  transition: color 0.15s ease;
}

.navbar-icon:hover {
  color: var(--brand);
}

.navbar-burger {
  display: none;
}

/* 图标由 html[data-theme] 决定显示，服务端渲染与首屏不闪烁、不产生水合差异 */
.icon-sun {
  display: none;
}

:global(html[data-theme='dark']) .icon-moon {
  display: none;
}

:global(html[data-theme='dark']) .icon-sun {
  display: block;
}

:global(html[data-theme='dark']) .navbar {
  border-bottom: 1px solid var(--border);
  backdrop-filter: blur(8px);
}

/* ---------- 移动端抽屉导航 ---------- */
.drawer-overlay {
  position: fixed;
  inset: 0;
  z-index: 95;
  background: var(--overlay);
}

.drawer-panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 96;
  display: flex;
  flex-direction: column;
  width: min(300px, 82vw);
  background: var(--modal-bg);
  box-shadow: -8px 0 24px rgba(0, 0, 0, 0.18);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.drawer-head {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  height: 52px;
  padding: 0 10px 0 16px;
  border-bottom: 1px solid var(--border);
}

.drawer-brand {
  color: var(--muted);
  font-size: 1.0625rem;
  line-height: 52px;
  transition: color 0.15s ease;
}

.drawer-brand:hover {
  color: var(--brand);
}

.drawer-close {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius);
  color: var(--text);
  font-size: 16px;
  transition: color 0.15s ease;
}

.drawer-close:hover {
  color: var(--brand);
}

.drawer-search {
  display: flex;
  flex: none;
  gap: 8px;
  align-items: center;
  height: 38px;
  margin: 12px 12px 4px;
  padding: 0 12px;
  border-radius: var(--radius);
  background: var(--btn-bg);
  color: var(--muted);
  font-size: 13px;
  text-align: left;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.drawer-search:hover {
  background: var(--btn-bg-hover);
  color: var(--text);
}

.drawer-search svg {
  flex: none;
  font-size: 15px;
}

.drawer-kbd {
  margin-left: auto;
  padding: 1px 6px;
  border: 1px solid var(--border);
  border-radius: 3px;
  background: var(--card);
  color: var(--muted);
  font-family: var(--font-code);
  font-size: 11px;
  line-height: 1.5;
}

.drawer-nav {
  display: flex;
  flex-direction: column;
  padding: 8px 0;
}

.drawer-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 48px;
  padding: 0 16px;
  border-left: 3px solid transparent;
  color: var(--text);
  font-size: 14px;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.drawer-item:hover {
  background: var(--btn-bg);
  color: var(--brand);
}

.drawer-item.is-active {
  border-left-color: var(--brand);
  background: var(--brand-soft);
  color: var(--brand);
  font-weight: 500;
}

.drawer-arrow {
  flex: none;
  color: var(--muted);
  font-size: 14px;
}

.drawer-item.is-active .drawer-arrow,
.drawer-item:hover .drawer-arrow {
  color: var(--brand);
}

.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity 0.2s ease;
}

.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}

.drawer-slide-enter-active,
.drawer-slide-leave-active {
  transition: transform 0.22s ease;
}

.drawer-slide-enter-from,
.drawer-slide-leave-to {
  transform: translateX(100%);
}

@media (max-width: 768px) {
  .navbar-menu {
    display: none;
  }

  .navbar-inner {
    gap: 4px;
  }

  .navbar-brand {
    margin-right: 4px;
  }

  .navbar-icon {
    width: 36px;
    height: 36px;
  }

  .navbar-burger {
    display: grid;
  }
}
</style>
