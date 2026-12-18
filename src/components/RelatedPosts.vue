<script setup lang="ts">
import { computed } from 'vue'
import { getRelatedPosts, type PostMeta } from '@/utils/posts'
import { postPath } from '@/utils/url'

// 相关文章：同标签每个 +2 分、同分类 +1 分，取分数最高的 3 篇；0 篇时整个区块不渲染
const props = defineProps<{ post: PostMeta }>()
const related = computed(() => getRelatedPosts(props.post, 3))
</script>

<template>
  <section v-if="related.length" class="card related-card" aria-label="相关文章">
    <h2 class="related-title">相关文章</h2>
    <div class="related-grid">
      <RouterLink
        v-for="item in related"
        :key="item.slug"
        class="related-item"
        :to="postPath(item.slug)"
      >
        <span class="related-name">{{ item.title }}</span>
        <span class="related-meta">
          {{ item.date }}<template v-if="item.categories.length"> · {{ item.categories[0] }}</template>
        </span>
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
.related-card {
  margin-bottom: var(--gap);
}

.related-title {
  margin: 0 0 12px;
  color: var(--muted);
  font-size: 13px;
  font-weight: 400;
  letter-spacing: 0.02em;
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.related-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text);
  transition: border-color 0.15s ease;
}

.related-item:hover {
  border-color: var(--brand);
}

.related-name {
  display: -webkit-box;
  overflow: hidden;
  color: var(--heading);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.related-item:hover .related-name {
  color: var(--brand);
}

.related-meta {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.4;
}

@media (max-width: 900px) {
  .related-grid {
    grid-template-columns: 1fr;
  }
}
</style>
