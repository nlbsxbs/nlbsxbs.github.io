<script setup lang="ts">
import { tags } from '@/utils/posts'
import { tagPath } from '@/utils/url'
import SidebarWidget from './SidebarWidget.vue'
</script>

<template>
  <SidebarWidget title="标签">
    <div class="tag-cloud">
      <RouterLink
        v-for="tag in tags"
        :key="tag.name"
        class="tag-pill"
        :to="tagPath(tag.name)"
      >
        <span class="tag-name">{{ tag.name }}</span>
        <span class="tag-count">{{ tag.count }}</span>
      </RouterLink>
    </div>
  </SidebarWidget>
</template>
