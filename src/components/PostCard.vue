<script setup lang="ts">
import type { PostMeta } from '@/utils/posts'
import { categoryPath, postPath } from '@/utils/url'

defineProps<{ post: PostMeta }>()
</script>

<template>
  <article class="card post-card">
    <div class="post-meta">
      <span class="meta-item">{{ post.date }} 发表</span>
      <span class="meta-item">{{ post.updated }} 更新</span>
      <RouterLink
        v-for="category in post.categories"
        :key="category"
        class="meta-item meta-cat"
        :to="categoryPath(category)"
      >
        {{ category }}
      </RouterLink>
      <span class="meta-item">{{ post.readingTime }} 分钟阅读</span>
    </div>

    <h2 class="post-title">
      <RouterLink :to="postPath(post.slug)" class="post-title-link">{{ post.title }}</RouterLink>
    </h2>

    <p class="post-excerpt">{{ post.excerpt }}</p>

    <RouterLink :to="postPath(post.slug)" class="btn-light">阅读更多</RouterLink>
  </article>
</template>

<style scoped>
.post-card {
  margin-bottom: var(--gap);
}

.post-card:hover {
  background: var(--card-hover);
  box-shadow: var(--shadow-card-hover);
}

.post-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  align-items: center;
  margin-bottom: 10px;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.03em;
  line-height: 1.5;
  text-transform: uppercase;
}

.meta-cat {
  color: var(--pink);
}

.meta-cat:hover {
  color: var(--brand);
}

.post-title {
  margin-bottom: 14px;
  color: var(--heading);
  font-size: 2rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.25;
}

.post-title-link {
  color: inherit;
}

.post-title-link:hover {
  color: var(--brand);
}

.post-excerpt {
  display: -webkit-box;
  overflow: hidden;
  margin-bottom: 16px;
  color: var(--text);
  font-size: 15px;
  line-height: 1.75;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

@media (max-width: 768px) {
  .post-title {
    font-size: 1.5rem;
  }
}
</style>
