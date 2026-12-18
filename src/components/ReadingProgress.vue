<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// 文章页顶部 2px 阅读进度条：fixed 定位不占布局，读完后淡出
const progress = ref(0)
let ticking = false

function updateProgress() {
  ticking = false
  if (typeof window === 'undefined') return
  const doc = document.documentElement
  const scrollable = doc.scrollHeight - window.innerHeight
  const ratio = scrollable > 0 ? window.scrollY / scrollable : 0
  progress.value = Math.min(1, Math.max(0, ratio))
}

function requestUpdate() {
  if (ticking) return
  ticking = true
  requestAnimationFrame(updateProgress)
}

onMounted(() => {
  updateProgress()
  window.addEventListener('scroll', requestUpdate, { passive: true })
  window.addEventListener('resize', requestUpdate)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', requestUpdate)
  window.removeEventListener('resize', requestUpdate)
})
</script>

<template>
  <div
    class="reading-progress"
    :class="{ 'is-done': progress >= 0.995 }"
    :style="{ transform: `scaleX(${progress})` }"
    aria-hidden="true"
  ></div>
</template>

<style scoped>
.reading-progress {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 60;
  width: 100%;
  height: 2px;
  background: var(--brand);
  pointer-events: none;
  transform-origin: 0 50%;
  transition:
    transform 0.1s linear,
    opacity 0.3s ease;
}

.reading-progress.is-done {
  opacity: 0;
}
</style>
