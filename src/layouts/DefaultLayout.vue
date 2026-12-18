<script setup lang="ts">
import ProfileCard from '@/components/ProfileCard.vue'
import CategoriesCard from '@/components/CategoriesCard.vue'
import ArchivesCard from '@/components/ArchivesCard.vue'
import TagsCard from '@/components/TagsCard.vue'
import RecentPostsCard from '@/components/RecentPostsCard.vue'

// 三栏骨架页（首页 / 归档 / 分类 / 标签 / 导航 / 文章页共用）：
// 左栏默认「个人资料 → 分类 → 归档 → 标签」，中栏主内容，右栏默认「最新文章」。
// 视口 ≥1288px 时三栏 25% / 50% / 25%，左栏 sticky；≤1287px 隐藏右栏（左 4 / 中 8）；≤768px 单栏（main → left）。
withDefaults(
  defineProps<{
    rightSticky?: boolean
  }>(),
  { rightSticky: false },
)
</script>

<template>
  <div class="container">
    <div class="columns">
      <aside class="column column-left" aria-label="侧边栏">
        <slot name="left">
          <ProfileCard />
          <CategoriesCard />
          <ArchivesCard />
          <TagsCard />
        </slot>
      </aside>

      <section class="column column-main" aria-label="主内容">
        <slot />
      </section>

      <aside class="column column-right" :class="{ 'is-sticky': rightSticky }" aria-label="右侧栏">
        <slot name="right">
          <RecentPostsCard />
        </slot>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.columns {
  display: grid;
  grid-template-areas: 'left main right';
  grid-template-columns: 25% 50% 25%;
  align-items: start;
  margin: 0 -12px;
}

.column {
  min-width: 0;
  padding: 0 12px;
}

.column-left {
  grid-area: left;
}

.column-main {
  grid-area: main;
}

.column-right {
  grid-area: right;
}

@media (min-width: 1288px) {
  .column-left {
    position: sticky;
    top: 76px;
  }

  .column-right.is-sticky {
    position: sticky;
    top: 76px;
  }
}

@media (max-width: 1287px) {
  .columns {
    grid-template-areas: 'left main';
    grid-template-columns: 33.3333% 66.6667%;
  }

  .column-right {
    display: none;
  }
}

@media (max-width: 768px) {
  .columns {
    grid-template-areas:
      'main'
      'left';
    grid-template-columns: 1fr;
    margin: 0;
  }

  .column {
    padding: 0;
  }

  .column-left {
    margin-top: 24px;
  }
}
</style>
