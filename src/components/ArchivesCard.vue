<script setup lang="ts">
import { archives } from '@/utils/posts'
import SidebarWidget from './SidebarWidget.vue'
</script>

<template>
  <SidebarWidget title="归档">
    <ul class="widget-list">
      <li v-for="archive in archives" :key="archive.key">
        <!-- 跳到归档页对应月份区块，并保留 sticky 导航高度偏移 -->
        <RouterLink
          class="widget-row"
          :to="{ path: '/archives/', hash: `#archive-${archive.key}` }"
        >
          <span class="row-text">{{ archive.label }}</span>
          <span class="badge">{{ archive.count }}</span>
        </RouterLink>
      </li>
    </ul>
  </SidebarWidget>
</template>
