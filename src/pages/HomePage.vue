<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { site } from '@/config/site'
import { posts } from '@/utils/posts'
import { absoluteUrl, pageSize, paginatedPath } from '@/utils/url'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import PostCard from '@/components/PostCard.vue'
import Pagination from '@/components/Pagination.vue'

const route = useRoute()
const perPage = pageSize()
const totalPages = computed(() => Math.max(1, Math.ceil(posts.length / perPage)))

// 当前页来自 /page/:page/；非法或超出范围时回落到有效范围
const currentPage = computed(() => {
  const raw = Number(route.params.page || 1)
  if (!Number.isInteger(raw) || raw < 1) return 1
  return Math.min(raw, totalPages.value)
})

const pagePosts = computed(() =>
  posts.slice((currentPage.value - 1) * perPage, currentPage.value * perPage),
)

const canonicalPath = computed(() => paginatedPath('/', currentPage.value))
const pageTitle = computed(() =>
  currentPage.value === 1 ? site.title : `第 ${currentPage.value} 页 · ${site.title}`,
)

useHead({
  title: pageTitle,
  meta: computed(() => [
    { name: 'description', content: site.description },
    { property: 'og:title', content: pageTitle.value },
    { property: 'og:description', content: site.description },
    { property: 'og:type', content: 'website' },
    { property: 'og:url', content: absoluteUrl(canonicalPath.value) },
  ]),
  link: computed(() => [{ rel: 'canonical', href: absoluteUrl(canonicalPath.value) }]),
})
</script>

<template>
  <DefaultLayout>
    <template v-if="pagePosts.length">
      <PostCard v-for="post in pagePosts" :key="post.slug" :post="post" />
    </template>
    <section v-else class="card page-card page-empty">还没有文章，写一篇 Markdown 放进 content/posts/ 就会出现在这里。</section>
    <Pagination base-path="/" :current-page="currentPage" :total-pages="totalPages" />
  </DefaultLayout>
</template>
