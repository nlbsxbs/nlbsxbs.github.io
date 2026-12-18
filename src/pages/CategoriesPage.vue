<script setup lang="ts">
import { computed } from 'vue'
import { useHead } from '@unhead/vue'
import { site } from '@/config/site'
import { categories, posts } from '@/utils/posts'
import { absoluteUrl, categoryPath } from '@/utils/url'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import AppIcon from '@/components/AppIcon.vue'

const description = computed(
  () => `${site.name} 博客的全部分类，共 ${categories.length} 个分类、${posts.length} 篇文章。`,
)

useHead({
  title: `分类 · ${site.name}`,
  meta: computed(() => [
    { name: 'description', content: description.value },
    { property: 'og:title', content: `分类 · ${site.name}` },
    { property: 'og:description', content: description.value },
    { property: 'og:type', content: 'website' },
    { property: 'og:url', content: absoluteUrl('/categories/') },
  ]),
  link: [{ rel: 'canonical', href: absoluteUrl('/categories/') }],
})
</script>

<template>
  <DefaultLayout>
    <section class="card page-card">
      <header class="page-head">
        <h1 class="page-title">分类</h1>
        <p class="page-desc">共 {{ categories.length }} 个分类 · {{ posts.length }} 篇文章</p>
      </header>

      <ul v-if="categories.length" class="taxonomy-list">
        <li v-for="category in categories" :key="category.name">
          <RouterLink class="taxonomy-row" :to="categoryPath(category.name)">
            <span class="taxonomy-name">
              <AppIcon name="folder" />
              <span>{{ category.name }}</span>
            </span>
            <span class="taxonomy-count">{{ category.count }} 篇</span>
          </RouterLink>
        </li>
      </ul>
      <p v-else class="page-empty">还没有分类。</p>
    </section>
  </DefaultLayout>
</template>
