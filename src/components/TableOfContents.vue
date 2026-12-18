<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import type { HeadingItem } from '@/utils/markdown'

const props = withDefaults(
  defineProps<{
    headings: HeadingItem[]
    variant?: 'card' | 'floating'
  }>(),
  { variant: 'card' },
)

const activeId = ref(props.headings[0]?.id || '')
const open = ref(false)
const panelId = `toc-panel-${useId()}`

let observer: IntersectionObserver | null = null
let ticking = false

// 结合 IntersectionObserver 与几何位置计算当前章节：
// 顶部回到第一个标题、章节之间没有标题的空档保持上一个标题、滚动到底部高亮最后一个标题
function pickActive() {
  if (typeof window === 'undefined' || !props.headings.length) return
  const offset = 84
  let current = props.headings[0].id
  for (const item of props.headings) {
    const el = document.getElementById(item.id)
    if (!el) continue
    if (el.getBoundingClientRect().top <= offset) current = item.id
    else break
  }
  const doc = document.documentElement
  if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
    const last = props.headings[props.headings.length - 1]
    if (last) current = last.id
  }
  activeId.value = current
}

function onScroll() {
  if (ticking) return
  ticking = true
  requestAnimationFrame(() => {
    ticking = false
    pickActive()
  })
}

function setupObserver() {
  observer?.disconnect()
  observer = null
  if (typeof window === 'undefined') return
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  pickActive()
  if (typeof IntersectionObserver === 'undefined') return

  const elements = props.headings
    .map((item) => document.getElementById(item.id))
    .filter((el): el is HTMLElement => Boolean(el))
  if (!elements.length) return

  // 标题进入/离开定位区时触发重算；同时监听滚动保证空档与首尾位置一致
  observer = new IntersectionObserver(pickActive, {
    rootMargin: '-64px 0px -55% 0px',
    threshold: 0,
  })
  elements.forEach((el) => observer?.observe(el))
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
}

function goTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  activeId.value = id
  open.value = false
}

watch(
  () => props.headings,
  async (headings) => {
    activeId.value = headings[0]?.id || ''
    await nextTick()
    setupObserver()
  },
)

onMounted(() => {
  setupObserver()
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  if (typeof window !== 'undefined') {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
  }
})
</script>

<template>
  <section v-if="variant === 'card'" class="card toc-card" aria-label="文章目录">
    <h3 class="widget-title">目录</h3>
    <nav class="toc-nav" aria-label="目录导航">
      <ul class="toc-list">
        <li
          v-for="item in headings"
          :key="item.id"
          class="toc-item"
          :class="[`toc-level-${item.level}`, { 'is-active': item.id === activeId }]"
        >
          <a
            :href="`#${item.id}`"
            class="toc-link"
            :aria-current="item.id === activeId ? 'location' : undefined"
            @click.prevent="goTo(item.id)"
          >
            {{ item.text }}
          </a>
        </li>
      </ul>
    </nav>
  </section>

  <div v-else class="toc-floating">
    <Transition name="toc-panel">
      <nav v-if="open" :id="panelId" class="card toc-panel" aria-label="文章目录">
        <h3 class="widget-title">目录</h3>
        <ul class="toc-list">
          <li
            v-for="item in headings"
            :key="item.id"
            class="toc-item"
            :class="[`toc-level-${item.level}`, { 'is-active': item.id === activeId }]"
          >
            <a
              :href="`#${item.id}`"
              class="toc-link"
              :aria-current="item.id === activeId ? 'location' : undefined"
              @click.prevent="goTo(item.id)"
            >
              {{ item.text }}
            </a>
          </li>
        </ul>
      </nav>
    </Transition>

    <button
      type="button"
      class="toc-fab"
      :aria-expanded="open"
      :aria-controls="panelId"
      aria-label="展开文章目录"
      title="文章目录"
      @click="open = !open"
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        stroke-width="1.9"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M8 6h12M8 12h12M8 18h12" />
        <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
        <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.toc-card {
  margin-bottom: var(--gap);
}

.toc-list {
  display: flex;
  flex-direction: column;
}

.toc-link {
  display: block;
  padding: 5px 0 5px 12px;
  border-left: 2px solid transparent;
  color: var(--text);
  font-size: 13px;
  line-height: 1.5;
  overflow-wrap: anywhere;
  transition:
    color 0.15s ease,
    border-color 0.15s ease;
}

.toc-level-3 .toc-link {
  padding-left: 24px;
  color: var(--muted);
  font-size: 12.5px;
}

.toc-link:hover {
  color: var(--brand);
}

.toc-item.is-active > .toc-link {
  border-left-color: var(--brand);
  color: var(--brand);
  font-weight: 500;
}

.toc-floating {
  display: none;
}

@media (max-width: 1287px) {
  .toc-floating {
    position: fixed;
    right: 16px;
    bottom: 72px;
    z-index: 45;
    display: block;
  }

  .toc-fab {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--brand);
    box-shadow: var(--shadow-card);
    color: #ffffff;
    transition:
      background-color 0.15s ease,
      color 0.15s ease;
  }

  .toc-fab:hover {
    background: var(--brand-hover);
  }

  .toc-panel {
    position: absolute;
    right: 0;
    bottom: 56px;
    width: min(260px, calc(100vw - 32px));
    max-height: 52vh;
    padding: 16px 18px;
    overflow-y: auto;
  }
}

.toc-panel-enter-active,
.toc-panel-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.toc-panel-enter-from,
.toc-panel-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
</style>
