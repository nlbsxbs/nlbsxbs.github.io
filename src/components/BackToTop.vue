<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from './AppIcon.vue'

// 右下角回到顶部：滚动超过 400px 后出现，平滑回到顶部（尊重 prefers-reduced-motion）
const visible = ref(false)
let ticking = false

function update() {
  ticking = false
  if (typeof window === 'undefined') return
  visible.value = window.scrollY > 400
}

function requestUpdate() {
  if (ticking) return
  ticking = true
  requestAnimationFrame(update)
}

function scrollToTop() {
  if (typeof window === 'undefined') return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
}

onMounted(() => {
  update()
  window.addEventListener('scroll', requestUpdate, { passive: true })
  window.addEventListener('resize', requestUpdate)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', requestUpdate)
  window.removeEventListener('resize', requestUpdate)
})
</script>

<template>
  <Transition name="back-top">
    <button
      v-if="visible"
      type="button"
      class="back-to-top"
      aria-label="回到顶部"
      title="回到顶部"
      @click="scrollToTop"
    >
      <AppIcon name="arrow-up" />
    </button>
  </Transition>
</template>

<style scoped>
.back-to-top {
  position: fixed;
  right: 16px;
  bottom: 20px;
  z-index: 40;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--brand);
  box-shadow: var(--shadow-card);
  color: #ffffff;
  font-size: 17px;
  transition:
    background-color 0.15s ease,
    opacity 0.2s ease,
    transform 0.2s ease;
}

.back-to-top:hover {
  background: var(--brand-hover);
}

.back-top-enter-active,
.back-top-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.back-top-enter-from,
.back-top-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media print {
  .back-to-top {
    display: none;
  }
}
</style>
