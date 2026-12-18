<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { closeSearch } from '@/composables/useSearchState'
import {
  EMPTY_GROUPS,
  countResults,
  loadSearchIndex,
  searchAll,
  type SearchGroups,
  type SearchResultItem,
} from '@/composables/useSearch'
import AppIcon from './AppIcon.vue'

const router = useRouter()

const query = ref('')
const pinyinEnabled = ref(true)
const ready = ref(false)
const loadFailed = ref(false)
const activeIndex = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)
const resultsEl = ref<HTMLElement | null>(null)

const loading = computed(() => !ready.value && !loadFailed.value)

const results = computed<SearchGroups>(() => {
  if (!ready.value) return EMPTY_GROUPS
  return searchAll(query.value, pinyinEnabled.value)
})

const totalCount = computed(() => countResults(results.value))

const visibleGroups = computed(() => {
  const groups: Array<{ key: keyof SearchGroups; label: string; items: SearchResultItem[] }> = [
    { key: 'posts', label: '文章', items: results.value.posts },
    { key: 'pages', label: '页面', items: results.value.pages },
    { key: 'categories', label: '分类', items: results.value.categories },
    { key: 'tags', label: '标签', items: results.value.tags },
  ]
  return groups.filter((group) => group.items.length > 0)
})

const flatItems = computed<SearchResultItem[]>(() =>
  visibleGroups.value.flatMap((group) => group.items),
)

const activeKey = computed(() => flatItems.value[activeIndex.value]?.key || '')

watch([query, pinyinEnabled], () => {
  activeIndex.value = 0
})

watch(flatItems, (items) => {
  if (activeIndex.value >= items.length) activeIndex.value = 0
})

function go(item: SearchResultItem) {
  closeSearch()
  if (router.currentRoute.value.fullPath === item.to) return
  void router.push(item.to)
}

function setActiveByKey(key: string) {
  const index = flatItems.value.findIndex((item) => item.key === key)
  if (index >= 0) activeIndex.value = index
}

function scrollActiveIntoView() {
  void nextTick(() => {
    const active = resultsEl.value?.querySelector<HTMLElement>('.search-item.is-active')
    active?.scrollIntoView({ block: 'nearest' })
  })
}

function moveActive(step: number) {
  const total = flatItems.value.length
  if (!total) return
  activeIndex.value = (activeIndex.value + step + total) % total
  scrollActiveIntoView()
}

function onKeydown(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeSearch()
    return
  }
  if (event.key === 'ArrowDown') {
    if (!flatItems.value.length) return
    event.preventDefault()
    moveActive(1)
    return
  }
  if (event.key === 'ArrowUp') {
    if (!flatItems.value.length) return
    event.preventDefault()
    moveActive(-1)
    return
  }
  if (event.key === 'Enter') {
    const focused = document.activeElement
    // 只有焦点在输入框（或弹层本身）时 Enter 才跳转当前选中项；光标在复选框 / 关闭按钮上保留原生行为
    if (focused !== inputEl.value || event.target !== inputEl.value) return
    const item = flatItems.value[activeIndex.value]
    if (!item) return
    event.preventDefault()
    go(item)
  }
}

let previousOverflow = ''
let previousPaddingRight = ''
let lastFocused: HTMLElement | null = null

onMounted(() => {
  lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
  previousOverflow = document.body.style.overflow
  previousPaddingRight = document.body.style.paddingRight
  document.body.style.overflow = 'hidden'
  if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`
  window.addEventListener('keydown', onKeydown, true)
  void nextTick(() => inputEl.value?.focus())

  loadSearchIndex()
    .then(() => {
      ready.value = true
    })
    .catch((error) => {
      loadFailed.value = true
      console.warn('[search] 搜索索引加载失败', error)
    })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown, true)
  document.body.style.overflow = previousOverflow
  document.body.style.paddingRight = previousPaddingRight
  lastFocused?.focus?.()
})
</script>

<template>
  <Teleport to="body">
    <div class="search-overlay" role="presentation" @click.self="closeSearch">
      <div class="search-modal" role="dialog" aria-modal="true" aria-label="站内搜索">
        <div class="search-bar">
          <AppIcon name="search" class="search-bar-icon" />
          <input
            ref="inputEl"
            v-model="query"
            class="search-input"
            type="text"
            role="searchbox"
            placeholder="想要查找什么…"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            aria-label="搜索关键词"
            aria-controls="search-results"
            :aria-activedescendant="activeKey ? `search-option-${activeKey}` : undefined"
          />
          <label class="pinyin-toggle" title="同时匹配拼音全拼与首字母">
            <input v-model="pinyinEnabled" type="checkbox" />
            <span class="checkbox-box" aria-hidden="true"><AppIcon name="check" /></span>
            <span>拼音检索</span>
          </label>
          <button type="button" class="search-close" aria-label="关闭搜索" title="关闭（Esc）" @click="closeSearch">
            <AppIcon name="close" />
          </button>
        </div>

        <div id="search-results" ref="resultsEl" class="search-results" role="listbox" aria-label="搜索结果">
          <p v-if="loading" class="search-hint">加载搜索索引中…</p>
          <p v-else-if="loadFailed" class="search-hint is-error">
            搜索索引加载失败，请检查网络后重试。
          </p>
          <p v-else-if="!query.trim()" class="search-hint">
            输入关键词搜索文章、页面、分类和标签；支持中文、拼音全拼与首字母。
          </p>
          <p v-else-if="totalCount === 0" class="search-hint">
            没有找到与「{{ query.trim() }}」相关的结果
          </p>
          <template v-else>
            <section v-for="group in visibleGroups" :key="group.key" class="search-group">
              <h3 class="search-group-title">{{ group.label }}</h3>
              <button
                v-for="item in group.items"
                :id="`search-option-${item.key}`"
                :key="item.key"
                type="button"
                class="search-item"
                :class="{ 'is-active': item.key === activeKey }"
                role="option"
                :aria-selected="item.key === activeKey"
                @mouseenter="setActiveByKey(item.key)"
                @focus="setActiveByKey(item.key)"
                @click="go(item)"
              >
                <span class="search-item-icon"><AppIcon :name="item.icon" /></span>
                <span class="search-item-body">
                  <span class="search-item-title">
                    <template v-for="(segment, index) in item.titleSegments" :key="index">
                      <mark v-if="segment.hit">{{ segment.text }}</mark>
                      <template v-else>{{ segment.text }}</template>
                    </template>
                  </span>
                  <span class="search-item-snippet">
                    <template v-for="(segment, index) in item.snippetSegments" :key="index">
                      <mark v-if="segment.hit">{{ segment.text }}</mark>
                      <template v-else>{{ segment.text }}</template>
                    </template>
                  </span>
                </span>
              </button>
            </section>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.search-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  padding: 10vh 16px 24px;
  overflow-y: auto;
  background: var(--overlay);
}

.search-modal {
  display: flex;
  flex-direction: column;
  width: min(640px, 92vw);
  max-height: min(74vh, 640px);
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--modal-bg);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.28);
  color: var(--text);
}

.search-bar {
  display: flex;
  flex: none;
  gap: 8px;
  align-items: center;
  padding: 11px 12px 11px 14px;
  border-bottom: 1px solid var(--border);
}

.search-bar-icon {
  flex: none;
  color: var(--muted);
  font-size: 15px;
}

.search-input {
  flex: 1;
  min-width: 0;
  padding: 4px 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 15px;
  line-height: 1.5;
}

.search-input::placeholder {
  color: var(--muted);
}

.search-input::-webkit-search-cancel-button {
  display: none;
}

.search-bar:focus-within {
  border-bottom-color: var(--brand);
}

.pinyin-toggle {
  display: inline-flex;
  flex: none;
  gap: 5px;
  align-items: center;
  color: var(--text);
  font-size: 12.5px;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
}

.pinyin-toggle input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.checkbox-box {
  display: grid;
  flex: none;
  place-items: center;
  width: 14px;
  height: 14px;
  border: 1px solid var(--border);
  border-radius: 2px;
  background: transparent;
  color: #ffffff;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;
}

.checkbox-box :deep(svg) {
  font-size: 10px;
  opacity: 0;
}

.pinyin-toggle input:checked + .checkbox-box {
  border-color: var(--brand);
  background: var(--brand);
}

.pinyin-toggle input:checked + .checkbox-box :deep(svg) {
  opacity: 1;
}

.pinyin-toggle input:focus-visible + .checkbox-box {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}

.search-close {
  display: grid;
  flex: none;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: var(--radius);
  color: var(--muted);
  font-size: 15px;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.search-close:hover {
  background: var(--btn-bg);
  color: var(--text);
}

.search-results {
  flex: 1;
  min-height: 0;
  padding: 6px 0 10px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.search-hint {
  margin: 0;
  padding: 28px 20px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.7;
  text-align: center;
}

.search-hint.is-error {
  color: var(--pink);
}

.search-group + .search-group {
  margin-top: 2px;
}

.search-group-title {
  margin: 0;
  padding: 8px 16px 4px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 400;
  letter-spacing: 0.04em;
  line-height: 1.5;
}

.search-item {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  width: calc(100% - 12px);
  margin: 0 6px;
  padding: 8px 10px;
  border-radius: var(--radius);
  color: var(--text);
  text-align: left;
  transition: background-color 0.1s ease;
}

.search-item.is-active {
  background: var(--btn-bg);
}

.search-item-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 18px;
  height: 20px;
  color: var(--muted);
  font-size: 14px;
}

.search-item-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.search-item-title {
  overflow: hidden;
  color: var(--heading);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.search-item-snippet {
  overflow: hidden;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.55;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.search-item mark {
  padding: 0 1px;
  border-radius: 2px;
  background: var(--mark-bg);
  color: var(--mark-text);
}

@media (max-width: 600px) {
  .search-overlay {
    padding: 12px 10px 20px;
  }

  .search-modal {
    width: 100%;
    max-height: 82vh;
  }

  .search-bar {
    gap: 6px;
    padding: 10px 8px 10px 10px;
  }

  .pinyin-toggle {
    gap: 4px;
    font-size: 12px;
  }
}
</style>
