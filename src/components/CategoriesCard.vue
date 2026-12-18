<script setup lang="ts">
import { categories } from '@/utils/posts'
import { categoryPath } from '@/utils/url'
import SidebarWidget from './SidebarWidget.vue'
</script>

<template>
  <SidebarWidget title="分类">
    <ul class="widget-list">
      <li v-for="category in categories" :key="category.name">
        <RouterLink class="widget-row" :to="categoryPath(category.name)">
          <span class="row-text">{{ category.name }}</span>
          <span class="badge">{{ category.count }}</span>
        </RouterLink>
      </li>
    </ul>
  </SidebarWidget>
</template>
