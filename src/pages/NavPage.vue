<script setup lang="ts">
import { computed } from 'vue'
import { useHead } from '@unhead/vue'
import { site } from '@/config/site'
import { absoluteUrl } from '@/utils/url'
import { renderSimpleMarkdown } from '@/utils/markdown'
import '@/styles/markdown.css'
import DefaultLayout from '@/layouts/DefaultLayout.vue'

// 导航页内容来自 content/pages/nav.md（构建时打包进本页 chunk，纯静态）
const navSources = import.meta.glob('../../content/pages/nav.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const navRaw = Object.values(navSources)[0] || '# 导航\n\n暂无导航内容。'
const navHtml = computed(() => renderSimpleMarkdown(navRaw))
const description = '常用技术站点、工具与本站栏目导航。'

useHead({
  title: `导航 · ${site.name}`,
  meta: [
    { name: 'description', content: description },
    { property: 'og:title', content: `导航 · ${site.name}` },
    { property: 'og:description', content: description },
    { property: 'og:type', content: 'website' },
    { property: 'og:url', content: absoluteUrl('/about/') },
  ],
  link: [{ rel: 'canonical', href: absoluteUrl('/about/') }],
})
</script>

<template>
  <DefaultLayout>
    <article class="card page-card nav-page">
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div class="article-content" v-html="navHtml"></div>
    </article>
  </DefaultLayout>
</template>
