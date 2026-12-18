<script setup lang="ts">
import { computed } from 'vue'
import { useHead } from '@unhead/vue'
import { site } from '@/config/site'
import { archives, posts } from '@/utils/posts'
import { absoluteUrl, categoryPath, postPath } from '@/utils/url'
import DefaultLayout from '@/layouts/DefaultLayout.vue'

const groups = computed(() =>
  archives
    .map((archive) => ({
      ...archive,
      posts: posts.filter((post) => post.date.startsWith(archive.key)),
    }))
    .filter((group) => group.posts.length > 0),
)

const description = computed(() => `${site.name} 的全部文章归档，共 ${posts.length} 篇文章，按年月倒序排列。`)

useHead({
  title: `归档 · ${site.name}`,
  meta: computed(() => [
    { name: 'description', content: description.value },
    { property: 'og:title', content: `归档 · ${site.name}` },
    { property: 'og:description', content: description.value },
    { property: 'og:type', content: 'website' },
    { property: 'og:url', content: absoluteUrl('/archives/') },
  ]),
  link: [{ rel: 'canonical', href: absoluteUrl('/archives/') }],
})
</script>

<template>
  <DefaultLayout>
    <section class="card page-card">
      <header class="page-head">
        <h1 class="page-title">归档</h1>
        <p class="page-desc">共 {{ posts.length }} 篇文章 · {{ groups.length }} 个月份，按时间倒序排列</p>
      </header>

      <template v-if="groups.length">
        <section v-for="group in groups" :id="`archive-${group.key}`" :key="group.key" class="archive-group">
          <h2 class="archive-month">
            <span>{{ group.label }}</span>
            <span class="badge">{{ group.count }}</span>
          </h2>
          <ul class="archive-list">
            <li v-for="post in group.posts" :key="post.slug" class="archive-item">
              <time class="archive-date" :datetime="post.date">{{ post.date.slice(5) }}</time>
              <RouterLink class="archive-link" :to="postPath(post.slug)">{{ post.title }}</RouterLink>
              <RouterLink
                v-if="post.categories.length"
                class="archive-cat"
                :to="categoryPath(post.categories[0])"
              >
                {{ post.categories[0] }}
              </RouterLink>
            </li>
          </ul>
        </section>
      </template>
      <p v-else class="page-empty">还没有文章。</p>
    </section>
  </DefaultLayout>
</template>
