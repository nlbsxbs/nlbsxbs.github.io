<script setup lang="ts">
import { computed } from 'vue'
import { site } from '@/config/site'
import { stats } from '@/utils/posts'
import { withBase } from '@/utils/url'
import AppIcon from './AppIcon.vue'

const statItems = computed(() => [
  { label: '文章', value: stats.posts, to: '/archives/' },
  { label: '分类', value: stats.categories, to: '/categories/' },
  { label: '标签', value: stats.tags, to: '/tags/' },
])

function socialHref(url: string) {
  return url.startsWith('/') ? withBase(url) : url
}

function isExternal(url: string) {
  return /^https?:\/\//i.test(url)
}
</script>

<template>
  <section class="card profile-card" aria-label="个人资料">
    <RouterLink to="/" class="avatar-link" aria-label="返回首页">
      <img
        class="avatar"
        :src="withBase(site.avatar)"
        :alt="`${site.profile.name} 的头像`"
        width="112"
        height="112"
      />
    </RouterLink>

    <p class="profile-name">{{ site.profile.name }}</p>
    <p class="profile-location">
      <AppIcon name="location" class="pin" />
      <span>{{ site.profile.location }}</span>
    </p>

    <ul class="stats">
      <li v-for="item in statItems" :key="item.label" class="stat">
        <RouterLink :to="item.to" class="stat-link">
          <span class="stat-label">{{ item.label }}</span>
          <span class="stat-value">{{ item.value }}</span>
        </RouterLink>
      </li>
    </ul>

    <a
      class="follow-btn"
      :href="site.profile.followUrl"
      target="_blank"
      rel="noopener"
    >
      {{ site.profile.followText }}
    </a>

    <ul class="social">
      <li v-for="item in site.social" :key="item.name">
        <a
          class="social-link"
          :href="socialHref(item.url)"
          :target="isExternal(item.url) ? '_blank' : undefined"
          :rel="isExternal(item.url) ? 'noopener' : undefined"
          :aria-label="item.name"
          :title="item.name"
        >
          <AppIcon :name="item.icon" />
        </a>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.profile-card {
  margin-bottom: var(--gap);
  padding-top: 24px;
  padding-bottom: 18px;
  text-align: center;
}

.avatar-link {
  display: inline-block;
  margin-bottom: 12px;
  border-radius: 50%;
}

.avatar {
  width: 112px;
  height: 112px;
  border-radius: 50%;
  object-fit: cover;
}

.profile-name {
  margin-bottom: 4px;
  color: var(--text);
  font-size: 15px;
  line-height: 1.5;
}

.profile-location {
  display: flex;
  gap: 4px;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  color: var(--text);
  font-size: 14px;
  line-height: 1.4;
}

.pin {
  flex: none;
  color: var(--text);
  font-size: 13px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin-bottom: 16px;
}

.stat-link {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: center;
  color: inherit;
}

.stat-link:hover {
  color: inherit;
}

.stat-label {
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.04em;
}

.stat-value {
  color: var(--heading);
  font-size: 22px;
  font-weight: 400;
  line-height: 1.2;
  transition: color 0.15s ease;
}

.stat-link:hover .stat-value {
  color: var(--brand);
}

.follow-btn {
  display: block;
  width: 100%;
  height: 38px;
  margin-bottom: 10px;
  border-radius: var(--radius-pill);
  background: var(--btn-primary-bg);
  color: var(--btn-primary-text);
  font-size: 14px;
  line-height: 38px;
  transition: background-color 0.15s ease;
}

.follow-btn:hover {
  background: var(--btn-primary-bg-hover);
  color: var(--btn-primary-text);
}

.social {
  display: flex;
  align-items: center;
  justify-content: space-around;
}

.social-link {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius);
  color: var(--text);
  font-size: 15px;
  transition: color 0.15s ease;
}

.social-link:hover {
  color: var(--brand);
}

/* 移动端：头像与昵称、定位并排的横向紧凑卡片，统计 / 关注 / 社交依次在下 */
@media (max-width: 768px) {
  .profile-card {
    display: grid;
    grid-template-areas:
      'avatar name'
      'avatar location'
      'stats stats'
      'follow follow'
      'social social';
    grid-template-columns: 64px minmax(0, 1fr);
    column-gap: 14px;
    align-items: center;
    margin-bottom: 16px;
    padding: 16px;
    text-align: left;
  }

  .avatar-link {
    grid-area: avatar;
    align-self: center;
    margin-bottom: 0;
  }

  .avatar {
    width: 64px;
    height: 64px;
  }

  .profile-name {
    grid-area: name;
    align-self: end;
    margin-bottom: 0;
    font-size: 15px;
    font-weight: 500;
  }

  .profile-location {
    grid-area: location;
    align-self: start;
    justify-content: flex-start;
    margin-bottom: 0;
    font-size: 13px;
  }

  .stats {
    grid-area: stats;
    margin: 14px 0 12px;
  }

  .follow-btn {
    grid-area: follow;
    height: 36px;
    margin-bottom: 8px;
    line-height: 36px;
    text-align: center;
  }

  .social {
    grid-area: social;
  }
}
</style>
