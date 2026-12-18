<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <section class="card widget">
    <h3 class="widget-title">{{ title }}</h3>
    <slot />
  </section>
</template>

<style scoped>
.widget {
  margin-bottom: var(--gap);
}
</style>
