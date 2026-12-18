<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { site } from '@/config/site'
import { categories, getPostsByCategory } from '@/utils/posts'
import { absoluteUrl, categoryPath, pageSize, paginatedPath } from '@/utils/url'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import AppIcon from '@/components/AppIcon.vue'
import PostCard from '@/components/PostCard.vue'
import Pagination from '@/components/Pagination.vue'

const route = useRoute()
const name = computed(() => String(route.params.name || ''))
const category = computed(() => categories.find((item) => item.name === name.value))
const allPosts = computed(() => getPostsByCategory(name.value))

const perPage = pageSize()
const totalPages = computed(() => Math.max(1, Math.ceil(allPosts.value.length / perPage)))
const currentPage = computed(() => {
  const raw = Number(route.params.page || 1)
  if (!Number.isInteger(raw) || raw < 1) return 1
  return Math.min(raw, totalPages.value)
})
const pagePosts = computed(() =>
  allPosts.value.slice((currentPage.value - 1) * perPage, currentPage.value * perPage),
)

const basePath = computed(() => categoryPath(name.value))
const canonicalPath = computed(() => paginatedPath(basePath.value, currentPage.value))
const pageTitle = computed(() => {
  if (!category.value) return `分类不存在 · ${site.name}`
  const prefix = `分类：${category.value.name}`
  return currentPage.value > 1 ? `${prefix} · 第 ${currentPage.value} 页 · ${site.name}` : `${prefix} · ${site.name}`
})
const description = computed(() =>
  category.value
    ? `${site.name} 的「${category.value.name}」分类文章，共 ${allPosts.value.length} 篇。`
    : '没有找到这个分类。',
)

useHead({
  title: pageTitle,
  meta: computed(() => [
    { name: 'description', content: description.value },
    { property: 'og:title', content: pageTitle.value },
    { property: 'og:description', content: description.value },
    { property: 'og:type', content: 'website' },
    ...(category.value ? [{ property: 'og:url', content: absoluteUrl(canonicalPath.value) }] : []),
  ]),
  link: computed(() =>
    category.value ? [{ rel: 'canonical', href: absoluteUrl(canonicalPath.value) }] : [],
  ),
})
</script>

<template>
  <DefaultLayout>
    <section class="card page-card taxonomy-head">
      <RouterLink to="/categories/" class="back-link">
        <AppIcon name="chevron-left" /> 全部分类
      </RouterLink>
      <template v-if="category">
        <h1 class="page-title">分类：{{ category.name }}</h1>
        <p class="page-desc">共 {{ allPosts.length }} 篇文章 · 第 {{ currentPage }} / {{ totalPages }} 页</p>
      </template>
      <template v-else>
        <h1 class="page-title">分类不存在</h1>
        <p class="page-desc">没有找到这个分类，可能链接有误或已被删除。</p>
      </template>
    </section>

    <template v-if="category">
      <PostCard v-for="post in pagePosts" :key="post.slug" :post="post" />
      <Pagination :base-path="basePath" :current-page="currentPage" :total-pages="totalPages" />
    </template>
  </DefaultLayout>
</template>
