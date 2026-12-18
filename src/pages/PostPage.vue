<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { site } from '@/config/site'
import { findPostBySlug } from '@/utils/posts'
import { getRenderedPost } from '@/utils/markdown'
import { absoluteUrl, categoryPath, postPath, tagPath } from '@/utils/url'
import { copyToClipboard } from '@/utils/clipboard'
// 直接挂在文章页路由 chunk 上，保证预渲染出的文章 HTML 首屏即带 KaTeX 样式
import 'katex/dist/katex.min.css'
import '@/styles/markdown.css'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import CodeBlock from '@/components/CodeBlock.vue'
import RecentPostsCard from '@/components/RecentPostsCard.vue'
import TableOfContents from '@/components/TableOfContents.vue'
import ImageLightbox from '@/components/ImageLightbox.vue'
import ReadingProgress from '@/components/ReadingProgress.vue'
import PostNav from '@/components/PostNav.vue'
import RelatedPosts from '@/components/RelatedPosts.vue'

interface LightboxImage {
  src: string
  alt: string
}

const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const post = computed(() => findPostBySlug(slug.value))
const rendered = computed(() => getRenderedPost(slug.value))
const blocks = computed(() => rendered.value?.blocks ?? [])
const headings = computed(() => rendered.value?.headings ?? [])
const canonicalUrl = computed(() => absoluteUrl(postPath(slug.value)))

useHead({
  title: computed(() => (post.value ? `${post.value.title} · ${site.name}` : `文章不存在 · ${site.name}`)),
  meta: computed(() => {
    const current = post.value
    if (!current) {
      return [
        { name: 'description', content: '没有找到这篇文章。' },
        { name: 'robots', content: 'noindex' },
      ]
    }
    const description = current.description || current.excerpt
    return [
      { name: 'description', content: description },
      { property: 'og:title', content: current.title },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'article' },
      { property: 'og:url', content: canonicalUrl.value },
    ]
  }),
  link: computed(() =>
    post.value
      ? [{ rel: 'canonical', href: canonicalUrl.value }]
      : [],
  ),
})

const lightbox = ref<LightboxImage | null>(null)
const toastMessage = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

function showToast(message: string) {
  toastMessage.value = message
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = ''
  }, 1500)
}

onBeforeUnmount(() => {
  if (toastTimer) clearTimeout(toastTimer)
})

async function handleContentClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  if (!target) return

  const anchorButton = target.closest('.heading-anchor') as HTMLElement | null
  if (anchorButton) {
    const id = anchorButton.dataset.headingId || ''
    if (!id) return
    const shareUrl = `${canonicalUrl.value}#${id}`
    const ok = await copyToClipboard(shareUrl)
    if (ok) {
      showToast('链接已复制')
      if (typeof window !== 'undefined') {
        window.history.replaceState(
          window.history.state,
          '',
          `${window.location.pathname}${window.location.search}#${id}`,
        )
      }
    } else {
      showToast('复制失败，请手动复制地址栏链接')
    }
    return
  }

  const image = target.closest('.article-content img') as HTMLImageElement | null
  if (image) {
    lightbox.value = { src: image.currentSrc || image.src, alt: image.alt || '' }
  }
}
</script>

<template>
  <div class="post-page">
    <ReadingProgress />

    <DefaultLayout right-sticky>
      <!-- 左栏沿用默认：个人资料卡 → 分类 → 归档 → 标签（与原 Icarus 文章页一致） -->
      <article v-if="post" class="card article-card">
        <header class="article-header">
          <h1 class="article-title">{{ post.title }}</h1>
          <div class="article-meta">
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
            <span class="meta-item">{{ post.wordCount }} 字</span>
            <span class="meta-item">{{ post.readingTime }} 分钟阅读</span>
          </div>
        </header>

        <div class="article-content" @click="handleContentClick">
          <template v-for="(block, index) in blocks" :key="block.type === 'code' ? `${slug}-${block.id}` : `${slug}-html-${index}`">
            <CodeBlock
              v-if="block.type === 'code'"
              :code="block.code"
              :lang="block.lang"
              :fold="block.fold"
              :title="block.title"
            />
            <div v-else class="md-html" v-html="block.html"></div>
          </template>
        </div>

        <footer v-if="site.license.enabled" class="article-license">
          <p>
            本文采用
            <a
              v-if="site.license.url"
              :href="site.license.url"
              target="_blank"
              rel="noopener"
            >{{ site.license.name }}</a>
            <template v-else>{{ site.license.name }}</template>
            许可
          </p>
        </footer>

        <div v-if="post.tags.length" class="article-tags" aria-label="文章标签">
          <span class="article-tags-hash" aria-hidden="true">#</span>
          <RouterLink
            v-for="tag in post.tags"
            :key="tag"
            class="article-tag"
            :to="tagPath(tag)"
            rel="tag"
          >
            {{ tag }}
          </RouterLink>
        </div>

        <PostNav :post="post" />
      </article>

      <article v-else class="card article-card article-missing">
        <h1 class="article-title">文章不存在</h1>
        <p class="missing-text">没有找到这篇文章，可能链接有误或文章已移动。</p>
        <RouterLink to="/" class="btn-light">返回首页</RouterLink>
      </article>

      <RelatedPosts v-if="post" :post="post" />

      <template #right>
        <TableOfContents v-if="headings.length" :headings="headings" variant="card" />
        <RecentPostsCard />
      </template>
    </DefaultLayout>

    <TableOfContents v-if="headings.length" :headings="headings" variant="floating" />

    <ImageLightbox v-model="lightbox" />

    <Transition name="toast">
      <div v-if="toastMessage" class="post-toast" role="status" aria-live="polite">
        {{ toastMessage }}
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.article-card {
  margin-bottom: var(--gap);
}

.article-title {
  margin: 0 0 10px;
  color: var(--heading);
  font-size: 2rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.article-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  align-items: center;
  margin-bottom: 22px;
  color: var(--muted);
  font-size: 12px;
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

.article-license {
  margin-top: 28px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
  color: var(--muted);
  font-size: 13px;
  line-height: 1.6;
}

.article-license p {
  margin: 0;
}

.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  align-items: center;
  margin-top: 20px;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.6;
}

.article-tags-hash {
  color: var(--muted);
  font-weight: 600;
}

.article-tag {
  color: var(--muted);
  overflow-wrap: anywhere;
  transition: color 0.15s ease;
}

.article-tag:hover {
  color: var(--brand);
}

.article-missing {
  padding: 32px 24px;
}

.missing-text {
  margin: 0 0 18px;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.7;
}

.post-toast {
  position: fixed;
  top: 66px;
  left: 50%;
  z-index: 90;
  max-width: calc(100vw - 32px);
  padding: 8px 14px;
  border-radius: var(--radius);
  background: #363636;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
  color: #ffffff;
  font-size: 13px;
  line-height: 1.4;
  pointer-events: none;
  transform: translateX(-50%);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -6px);
}

@media (max-width: 768px) {
  .article-card {
    padding: 20px 18px;
  }

  .article-title {
    font-size: 1.5rem;
  }
}
</style>
