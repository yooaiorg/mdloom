<script setup lang="ts">
import { MdEditor, config } from 'md-editor-v3'
import hljs from 'highlight.js/lib/common'
import 'highlight.js/styles/github.css'
import 'md-editor-v3/lib/style.css'

// 默认从 CDN 加载 highlight.js，离线或网络受限时代码预览无高亮，这里注入本地实例
config({
  editorExtensions: {
    highlight: { instance: hljs },
  },
})

const model = defineModel<string>({ default: '' })

withDefaults(
  defineProps<{
    theme?: 'light' | 'dark'
    placeholder?: string
  }>(),
  {
    theme: 'light',
    placeholder: '在这里开始写作…',
  },
)

const emit = defineEmits<{ save: [] }>()
</script>

<template>
  <MdEditor
    v-model="model"
    class="vue3-md-editor"
    :theme="theme"
    preview-theme="github"
    :placeholder="placeholder"
    :toolbars-exclude="['github']"
    @save="emit('save')"
  />
</template>

<style scoped>
.vue3-md-editor,
.vue3-md-editor:deep(.md-editor) {
  height: 100%;
}

.vue3-md-editor,
.vue3-md-editor:deep(.md-editor),
.vue3-md-editor:deep(.md-editor[data-theme='dark']) {
  --md-color: var(--ink) !important;
  --md-hover-color: var(--ink) !important;
  --md-bk-color: var(--paper-raised) !important;
  --md-bk-color-outstand: var(--paper-sunk) !important;
  --md-bk-hover-color: var(--paper-sunk) !important;
  --md-border-color: var(--line) !important;
  --md-border-hover-color: var(--ink-faint) !important;
  --md-border-active-color: var(--accent) !important;
  --md-scrollbar-bg-color: var(--paper-sunk) !important;
  --md-scrollbar-thumb-color: var(--line) !important;
  --md-scrollbar-thumb-hover-color: var(--ink-faint) !important;
  --md-scrollbar-thumb-active-color: var(--accent) !important;
}

/* CodeMirror 通过 JS 注入主题，直接覆盖其写死的背景与文字色 */
.vue3-md-editor:deep(.cm-editor),
.vue3-md-editor:deep(.cm-gutters),
.vue3-md-editor:deep(.cm-tooltip) {
  background-color: var(--paper-raised) !important;
  color: var(--ink) !important;
}

.vue3-md-editor:deep(.cm-activeLine),
.vue3-md-editor:deep(.cm-activeLineGutter) {
  background-color: var(--paper-sunk) !important;
}

.vue3-md-editor:deep(.cm-content) {
  caret-color: var(--accent) !important;
}
</style>
