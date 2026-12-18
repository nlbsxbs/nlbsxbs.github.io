<script setup lang="ts">
import { site } from '@/config/site'
import AppIcon from './AppIcon.vue'
</script>

<template>
  <footer class="footer">
    <div class="container footer-inner">
      <div class="footer-left">
        <RouterLink to="/" class="footer-brand">{{ site.name }}</RouterLink>
        <p class="footer-copy">
          {{ site.footer.copyright }} <span class="sep">·</span> {{ site.footer.poweredBy }}
        </p>
      </div>

      <div class="footer-icons">
        <a
          v-if="site.license.enabled"
          class="footer-icon"
          :href="site.license.url || '#'"
          target="_blank"
          rel="noopener"
          :aria-label="site.license.name"
          :title="site.license.name"
        >
          <AppIcon name="cc" />
        </a>
        <RouterLink to="/about/" class="footer-icon" aria-label="关于" title="关于">
          <AppIcon name="info" />
        </RouterLink>
        <a
          class="footer-icon"
          :href="site.github"
          target="_blank"
          rel="noopener"
          aria-label="GitHub"
          title="GitHub"
        >
          <AppIcon name="github" />
        </a>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  flex-shrink: 0;
  padding: 40px 0;
  background: var(--footer-bg);
  color: var(--muted);
  transition: background-color 0.2s ease;
}

.footer-inner {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
}

.footer-brand {
  display: block;
  margin-bottom: 6px;
  color: var(--muted);
  font-size: 1.125rem;
  line-height: 1.3;
}

.footer-brand:hover {
  color: var(--brand);
}

.footer-copy {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.sep {
  margin: 0 2px;
}

.footer-icons {
  display: flex;
  gap: 8px;
  align-items: center;
}

.footer-icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--btn-bg);
  color: var(--text);
  font-size: 14px;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.footer-icon:hover {
  background: var(--btn-bg-hover);
  color: var(--brand);
}

@media (max-width: 768px) {
  .footer-inner {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
