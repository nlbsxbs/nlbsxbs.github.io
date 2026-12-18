<script setup lang="ts">
import { computed } from 'vue'
import { useHead } from '@unhead/vue'
import { site } from '@/config/site'
import { tags } from '@/utils/posts'
import { absoluteUrl, tagPath } from '@/utils/url'
import DefaultLayout from '@/layouts/DefaultLayout.vue'

const description = computed(() => `${site.name} 博客的全部标签，共 ${tags.length} 个标签，点击查看对应文章。`)

useHead({
  title: `标签 · ${site.name}`,
  meta: computed(() => [
    { name: 'description', content: description.value },
    { property: 'og:title', content: `标签 · ${site.name}` },
    { property: 'og:description', content: description.value },
    { property: 'og:type', content: 'website' },
    { property: 'og:url', content: absoluteUrl('/tags/') },
  ]),
  link: [{ rel: 'canonical', href: absoluteUrl('/tags/') }],
})
</script>

<template>
  <DefaultLayout>
    <section class="card page-card">
      <header class="page-head">
        <h1 class="page-title">标签</h1>
        <p class="page-desc">共 {{ tags.length }} 个标签，点击标签查看对应文章</p>
      </header>

      <div v-if="tags.length" class="tag-cloud page-tag-cloud">
        <RouterLink v-for="tag in tags" :key="tag.name" class="tag-pill" :to="tagPath(tag.name)">
          <span class="tag-name">{{ tag.name }}</span>
          <span class="tag-count">{{ tag.count }}</span>
        </RouterLink>
      </div>
      <p v-else class="page-empty">还没有标签。</p>
    </section>
  </DefaultLayout>
</template>
