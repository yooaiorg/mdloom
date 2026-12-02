<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="not-found">
    <div class="not-found-code">404</div>
    <h1 class="not-found-title">页面走丢了</h1>
    <p class="not-found-text">你访问的地址不存在，或文章链接已失效。</p>
    <RouterLink class="not-found-link" to="/">返回编辑器</RouterLink>
  </main>
</template>

<style scoped>
.not-found {
  display: flex;
  min-height: 100dvh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 24px;
  text-align: center;
  color: var(--ink);
  background: var(--paper);
}

.not-found-code {
  font-family: var(--font-display);
  font-size: clamp(72px, 16vw, 128px);
  line-height: 1;
  letter-spacing: 0.06em;
  color: var(--accent);
}

.not-found-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 20px;
}

.not-found-text {
  margin: 0;
  font-size: 13px;
  color: var(--ink-soft);
}

.not-found-link {
  margin-top: 8px;
  padding: 9px 18px;
  border: 1px solid var(--accent);
  border-radius: 8px;
  font-size: 13px;
  color: var(--accent-strong);
  text-decoration: none;
  background: var(--accent-wash);
  transition:
    background 160ms ease,
    color 160ms ease;
}

.not-found-link:hover {
  color: #ffffff;
  background: var(--accent);
}

.not-found-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
</style>
