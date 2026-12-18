<script setup lang="ts">
import { posts } from '@/utils/posts'
import { categoryPath, postPath } from '@/utils/url'
import SidebarWidget from './SidebarWidget.vue'

const latest = posts.slice(0, 5)
</script>

<template>
  <SidebarWidget title="最新文章">
    <ul class="recent-list">
      <li v-for="post in latest" :key="post.slug" class="recent-item">
        <p class="recent-date">{{ post.date }}</p>
        <p class="recent-title">
          <RouterLink :to="postPath(post.slug)">{{ post.title }}</RouterLink>
        </p>
        <p v-if="post.categories.length" class="recent-cat">
          <template v-for="(category, index) in post.categories" :key="category">
            <span v-if="index > 0"> / </span>
            <RouterLink :to="categoryPath(category)">{{ category }}</RouterLink>
          </template>
        </p>
      </li>
    </ul>
  </SidebarWidget>
</template>

<style scoped>
.recent-item {
  padding: 12px 0;
}

.recent-item:first-child {
  padding-top: 0;
}

.recent-item:last-child {
  padding-bottom: 0;
}

.recent-item + .recent-item {
  border-top: 1px solid var(--border);
}

.recent-date {
  margin-bottom: 2px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.4;
}

.recent-title {
  margin-bottom: 4px;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.5;
}

.recent-title a {
  display: -webkit-box;
  overflow: hidden;
  color: var(--heading);
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.recent-title a:hover {
  color: var(--brand);
}

.recent-cat {
  font-size: 11px;
  line-height: 1.4;
}

.recent-cat a {
  color: var(--muted);
}

.recent-cat a:hover {
  color: var(--brand);
}
</style>
