<script setup lang="ts">
import { computed } from 'vue'
import { paginatedPath } from '@/utils/url'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  basePath: string
  currentPage: number
  totalPages: number
}>()

type PageItem = number | 'ellipsis'

const items = computed<PageItem[]>(() => {
  const total = props.totalPages
  const current = props.currentPage
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)

  const pages = new Set<number>([1, total, current - 1, current, current + 1])
  if (current <= 3) {
    pages.add(2)
    pages.add(3)
    pages.add(4)
  }
  if (current >= total - 2) {
    pages.add(total - 1)
    pages.add(total - 2)
    pages.add(total - 3)
  }
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b)
  const result: PageItem[] = []
  let previous = 0
  for (const page of sorted) {
    if (previous && page - previous > 1) {
      if (page - previous === 2) result.push(previous + 1)
      else result.push('ellipsis')
    }
    result.push(page)
    previous = page
  }
  return result
})

function link(page: number): string {
  return paginatedPath(props.basePath, page)
}
</script>

<template>
  <nav v-if="totalPages > 1" class="pagination" aria-label="文章分页">
    <RouterLink
      v-if="currentPage > 1"
      class="page-btn page-arrow"
      :to="link(currentPage - 1)"
      rel="prev"
      aria-label="上一页"
      title="上一页"
    >
      <AppIcon name="chevron-left" />
    </RouterLink>
    <span v-else class="page-btn page-arrow is-disabled" aria-hidden="true">
      <AppIcon name="chevron-left" />
    </span>

    <template v-for="(item, index) in items" :key="`${item}-${index}`">
      <span v-if="item === 'ellipsis'" class="page-ellipsis" aria-hidden="true">…</span>
      <span v-else-if="item === currentPage" class="page-btn is-current" aria-current="page">
        {{ item }}
      </span>
      <RouterLink v-else class="page-btn" :to="link(item)" :aria-label="`第 ${item} 页`">
        {{ item }}
      </RouterLink>
    </template>

    <RouterLink
      v-if="currentPage < totalPages"
      class="page-btn page-arrow"
      :to="link(currentPage + 1)"
      rel="next"
      aria-label="下一页"
      title="下一页"
    >
      <AppIcon name="chevron-right" />
    </RouterLink>
    <span v-else class="page-btn page-arrow is-disabled" aria-hidden="true">
      <AppIcon name="chevron-right" />
    </span>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  justify-content: center;
  margin: 0 0 var(--gap);
}

.page-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 34px;
  padding: 0 9px;
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: var(--shadow-card);
  color: var(--text);
  font-size: 13px;
  line-height: 1;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

a.page-btn:hover {
  color: var(--brand);
}

.page-btn.is-current {
  background: var(--brand);
  box-shadow: none;
  color: #ffffff;
  font-weight: 500;
}

.page-btn.is-disabled {
  box-shadow: none;
  background: transparent;
  color: var(--muted);
  opacity: 0.5;
}

.page-arrow {
  font-size: 15px;
}

.page-ellipsis {
  padding: 0 2px;
  color: var(--muted);
  font-size: 13px;
}
</style>
