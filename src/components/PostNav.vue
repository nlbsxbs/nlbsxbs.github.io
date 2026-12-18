<script setup lang="ts">
import { computed } from 'vue'
import { getPostNeighbors, type PostMeta } from '@/utils/posts'
import { postPath } from '@/utils/url'
import AppIcon from './AppIcon.vue'

// 上一篇 = 更早发布的一篇，下一篇 = 更晚发布的一篇；只渲染存在的方向
const props = defineProps<{ post: PostMeta }>()
const neighbors = computed(() => getPostNeighbors(props.post.slug))
const previous = computed(() => neighbors.value.previous)
const next = computed(() => neighbors.value.next)
</script>

<template>
  <nav v-if="previous || next" class="post-nav" aria-label="上一篇与下一篇">
    <RouterLink v-if="previous" class="post-nav-link is-prev" :to="postPath(previous.slug)" rel="prev">
      <span class="post-nav-dir">
        <AppIcon name="arrow-left" />
        <span>上一篇</span>
      </span>
      <span class="post-nav-title">{{ previous.title }}</span>
    </RouterLink>
    <span v-else class="post-nav-spacer" aria-hidden="true"></span>

    <RouterLink v-if="next" class="post-nav-link is-next" :to="postPath(next.slug)" rel="next">
      <span class="post-nav-dir">
        <span>下一篇</span>
        <AppIcon name="arrow-right" />
      </span>
      <span class="post-nav-title">{{ next.title }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.post-nav {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 24px;
  padding-top: 18px;
  border-top: 1px solid var(--border);
}

.post-nav-link {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text);
  transition:
    border-color 0.15s ease,
    color 0.15s ease;
}

.post-nav-link:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.post-nav-link.is-next {
  grid-column: 2;
  align-items: flex-end;
  text-align: right;
}

.post-nav-dir {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.4;
}

.post-nav-link:hover .post-nav-dir {
  color: var(--brand);
}

.post-nav-title {
  display: -webkit-box;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
</style>
