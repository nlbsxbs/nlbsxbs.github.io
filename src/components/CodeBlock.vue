<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId } from 'vue'
import type { CodeFold } from '@/utils/markdown'
import { highlightCode, splitHighlightLines } from '@/utils/highlight'
import { copyToClipboard } from '@/utils/clipboard'

const props = defineProps<{
  code: string
  lang: string
  fold: CodeFold
  title?: string
}>()

const highlighted = computed(() => highlightCode(props.code, props.lang || undefined))
const lines = computed(() => splitHighlightLines(highlighted.value.html))
const isLong = computed(() => lines.value.length > 30)
const foldable = computed(() => props.fold !== 'none')

const collapsed = ref(props.fold === 'folded')
const copied = ref(false)
const preId = `code-body-${useId()}`
let copyTimer: ReturnType<typeof setTimeout> | undefined

async function copyCode() {
  const ok = await copyToClipboard(props.code)
  if (!ok) return
  copied.value = true
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    copied.value = false
  }, 1500)
}

onBeforeUnmount(() => {
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <div
    class="code-block"
    :class="{
      'is-collapsible': foldable,
      'is-collapsed': collapsed,
      'is-long': isLong,
    }"
    :data-lang="highlighted.language"
  >
    <div class="code-toolbar">
      <div class="code-heading">
        <span class="code-lang">{{ highlighted.label }}</span>
        <span v-if="title" class="code-title">{{ title }}</span>
      </div>
      <div class="code-actions">
        <button
          v-if="foldable"
          type="button"
          class="code-btn code-fold"
          :aria-expanded="!collapsed"
          :aria-controls="preId"
          @click="collapsed = !collapsed"
        >
          {{ collapsed ? '展开' : '折叠' }}
        </button>
        <button
          type="button"
          class="code-btn code-copy"
          :class="{ 'is-copied': copied }"
          :aria-label="copied ? '代码已复制' : '复制代码'"
          @click="copyCode"
        >
          {{ copied ? '已复制' : '复制' }}
        </button>
      </div>
    </div>
    <pre :id="preId" class="code-pre"><code class="hljs" :class="`language-${highlighted.language}`"><span v-for="(line, index) in lines" :key="index" class="code-line" :data-line="index + 1" v-html="line || ' '"></span></code></pre>
  </div>
</template>
