<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { site } from '@/config/site'
import { getPostsByTag, tags } from '@/utils/posts'
import { absoluteUrl, pageSize, paginatedPath, tagPath } from '@/utils/url'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import AppIcon from '@/components/AppIcon.vue'
import PostCard from '@/components/PostCard.vue'
import Pagination from '@/components/Pagination.vue'

const route = useRoute()
const name = computed(() => String(route.params.name || ''))
const tag = computed(() => tags.find((item) => item.name === name.value))
const allPosts = computed(() => getPostsByTag(name.value))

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

const basePath = computed(() => tagPath(name.value))
const canonicalPath = computed(() => paginatedPath(basePath.value, currentPage.value))
const pageTitle = computed(() => {
  if (!tag.value) return `标签不存在 · ${site.name}`
  const prefix = `标签：${tag.value.name}`
  return currentPage.value > 1 ? `${prefix} · 第 ${currentPage.value} 页 · ${site.name}` : `${prefix} · ${site.name}`
})
const description = computed(() =>
  tag.value
    ? `${site.name} 的「${tag.value.name}」标签文章，共 ${allPosts.value.length} 篇。`
    : '没有找到这个标签。',
)

useHead({
  title: pageTitle,
  meta: computed(() => [
    { name: 'description', content: description.value },
    { property: 'og:title', content: pageTitle.value },
    { property: 'og:description', content: description.value },
    { property: 'og:type', content: 'website' },
    ...(tag.value ? [{ property: 'og:url', content: absoluteUrl(canonicalPath.value) }] : []),
  ]),
  link: computed(() =>
    tag.value ? [{ rel: 'canonical', href: absoluteUrl(canonicalPath.value) }] : [],
  ),
})
</script>

<template>
  <DefaultLayout>
    <section class="card page-card taxonomy-head">
      <RouterLink to="/tags/" class="back-link">
        <AppIcon name="chevron-left" /> 全部标签
      </RouterLink>
      <template v-if="tag">
        <h1 class="page-title">标签：{{ tag.name }}</h1>
        <p class="page-desc">共 {{ allPosts.length }} 篇文章 · 第 {{ currentPage }} / {{ totalPages }} 页</p>
      </template>
      <template v-else>
        <h1 class="page-title">标签不存在</h1>
        <p class="page-desc">没有找到这个标签，可能链接有误或已被删除。</p>
      </template>
    </section>

    <template v-if="tag">
      <PostCard v-for="post in pagePosts" :key="post.slug" :post="post" />
      <Pagination :base-path="basePath" :current-page="currentPage" :total-pages="totalPages" />
    </template>
  </DefaultLayout>
</template>
