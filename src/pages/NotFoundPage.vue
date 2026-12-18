<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { site } from '@/config/site'

useHead({ title: `页面未找到 · ${site.name}` })
</script>

<template>
  <div class="container">
    <section class="card not-found">
      <p class="code">404</p>
      <h1 class="title">页面未找到</h1>
      <p class="text">你访问的地址不存在，可能已经被移动或删除。</p>
      <RouterLink to="/" class="btn-light">返回首页</RouterLink>
    </section>
  </div>
</template>

<style scoped>
.not-found {
  padding: 56px 24px;
  text-align: center;
}

.code {
  margin-bottom: 8px;
  color: var(--brand);
  font-size: 3rem;
  font-weight: 600;
  line-height: 1;
}

.title {
  margin-bottom: 12px;
  color: var(--heading);
  font-size: 1.5rem;
  font-weight: 600;
}

.text {
  margin-bottom: 20px;
  color: var(--muted);
  font-size: 14px;
}
</style>
