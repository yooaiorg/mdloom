<script setup lang="ts">
type EditorMode = 'default' | 'wechat'

defineProps<{ modelValue: EditorMode }>()
const emit = defineEmits<{ 'update:modelValue': [value: EditorMode] }>()

const options = [
  { value: 'default', label: '默认' },
  { value: 'wechat', label: '公众号' },
] as const
</script>

<template>
  <div class="mode-tabs" role="tablist" aria-label="编辑模式">
    <button
      v-for="item in options"
      :key="item.value"
      class="mode-tab"
      :class="{ 'is-active': modelValue === item.value }"
      type="button"
      role="tab"
      :aria-selected="modelValue === item.value"
      @click="emit('update:modelValue', item.value)"
    >
      {{ item.label }}
    </button>
  </div>
</template>

<style scoped>
.mode-tabs {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--paper-sunk);
}

.mode-tab {
  min-width: 50px;
  padding: 4px 10px;
  border: 0;
  border-radius: 6px;
  font-size: 12px;
  line-height: 18px;
  color: var(--ink-soft);
  background: transparent;
  cursor: pointer;
  transition:
    background 160ms ease,
    color 160ms ease;
}

.mode-tab:hover {
  color: var(--ink);
}

.mode-tab.is-active {
  color: var(--accent-strong);
  background: var(--paper-raised);
  box-shadow: 0 1px 3px rgb(0 0 0 / 8%);
}

.mode-tab:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

@media (max-width: 767px) {
  .mode-tab {
    min-width: 44px;
    padding: 3px 6px;
    font-size: 11px;
  }
}
</style>
