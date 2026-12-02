<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { MdEditor, config, type ExposeParam, type ToolbarNames } from 'md-editor-v3'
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

type EditorMode = 'default' | 'wechat'

const props = withDefaults(
  defineProps<{
    theme?: 'light' | 'dark'
    placeholder?: string
    mode?: EditorMode
  }>(),
  {
    theme: 'light',
    placeholder: '在这里开始写作…',
    mode: 'default',
  },
)

const emit = defineEmits<{ save: [] }>()

const toolbarExpanded = shallowRef(false)
const editorRef = shallowRef<ExposeParam | null>(null)
const wrapperRef = useTemplateRef<HTMLDivElement>('wrapperRef')

const toolbarsExclude = computed<ToolbarNames[]>(() =>
  props.mode === 'wechat' ? ['github', 'preview', 'previewOnly', 'htmlPreview'] : ['github'],
)

function syncPreview(): void {
  editorRef.value?.togglePreview(props.mode === 'default')
}

function getScroller(): HTMLElement | null {
  return wrapperRef.value?.querySelector<HTMLElement>('.cm-scroller') ?? null
}

function scrollToRatio(ratio: number): void {
  const scroller = getScroller()
  if (!scroller) return
  const max = scroller.scrollHeight - scroller.clientHeight
  scroller.scrollTop = Math.max(0, Math.min(1, ratio)) * max
}

function scrollToLine(line: number): void {
  const view = editorRef.value?.getEditorView()
  if (!view) return
  const target = Math.min(Math.max(1, Math.round(line)), view.state.doc.lines)
  const pos = view.state.doc.line(target).from
  view.dispatch({ selection: { anchor: pos }, scrollIntoView: true })
}

defineExpose({ getScroller, scrollToRatio, scrollToLine })

onMounted(syncPreview)
watch(() => props.mode, syncPreview)
</script>

<template>
  <div
    ref="wrapperRef"
    class="vue3-md-editor"
    :class="{ 'is-toolbar-expanded': toolbarExpanded, 'is-wechat': mode === 'wechat' }"
  >
    <MdEditor
      ref="editorRef"
      v-model="model"
      :theme="theme"
      :preview="mode === 'default'"
      preview-theme="github"
      :placeholder="placeholder"
      :toolbars-exclude="toolbarsExclude"
      @save="emit('save')"
    />
    <button
      class="toolbar-toggle"
      type="button"
      :title="toolbarExpanded ? '收起工具栏' : '展开工具栏'"
      :aria-label="toolbarExpanded ? '收起工具栏' : '展开工具栏'"
      @click="toolbarExpanded = !toolbarExpanded"
    >
      <VanIcon :name="toolbarExpanded ? 'arrow-up' : 'arrow-down'" />
    </button>
  </div>
</template>

<style scoped>
.vue3-md-editor {
  position: relative;
}

.vue3-md-editor,
.vue3-md-editor :deep(.md-editor) {
  height: 100%;
}

.vue3-md-editor :deep(.md-editor),
.vue3-md-editor :deep(.md-editor[data-theme='dark']) {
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
.vue3-md-editor :deep(.cm-editor),
.vue3-md-editor :deep(.cm-gutters),
.vue3-md-editor :deep(.cm-tooltip) {
  background-color: var(--paper-raised) !important;
  color: var(--ink) !important;
}

.vue3-md-editor :deep(.cm-activeLine),
.vue3-md-editor :deep(.cm-activeLineGutter) {
  background-color: var(--paper-sunk) !important;
}

.vue3-md-editor :deep(.cm-content) {
  caret-color: var(--accent) !important;
}

/* Vant 的全局 reset 会把 ul/ol 的 list-style 置为 none，默认模式预览需要恢复列表标记 */
.vue3-md-editor :deep(.md-editor-preview ul) {
  list-style-type: disc;
}

.vue3-md-editor :deep(.md-editor-preview ol) {
  list-style-type: decimal;
}

/*
 * 公众号模式：沿用当前主题配色，只调整字号与行高贴近公众号正文。
 * 这里的 !important 仅用于覆盖 CodeMirror 注入的编辑器配色，不作用于文章内容。
 */
.vue3-md-editor.is-wechat :deep(.md-editor .cm-editor) {
  color: var(--ink) !important;
  background-color: var(--paper-raised) !important;
  font-size: 16px;
}

.vue3-md-editor.is-wechat :deep(.md-editor .cm-gutters) {
  color: var(--ink-faint) !important;
  background-color: var(--paper-raised) !important;
  border-right: 1px solid var(--line);
}

.vue3-md-editor.is-wechat :deep(.md-editor .cm-content) {
  padding: 16px 20px;
  line-height: 1.75;
  caret-color: var(--accent) !important;
}

.vue3-md-editor.is-wechat :deep(.md-editor .cm-activeLine),
.vue3-md-editor.is-wechat :deep(.md-editor .cm-activeLineGutter) {
  background-color: var(--paper-sunk) !important;
}

/* 展开/收起按钮：与工具栏外层同级，仅移动端显示 */
.toolbar-toggle {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 5;
  display: none;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 33px;
  padding: 0;
  border: none;
  border-inline-start: 1px solid var(--line);
  border-radius: 0;
  font-size: 14px;
  color: var(--ink-soft);
  background: var(--paper-raised);
  cursor: pointer;
}

.vue3-md-editor :deep(.md-editor-toolbar-wrapper) {
  box-sizing: border-box;
  min-height: 34px;
}

/* 移动端：按钮显示，展开时工具栏换行占多行，收起时保持单行横向滚动 */
@media (max-width: 767px) {
  .toolbar-toggle {
    display: inline-flex;
  }

  .vue3-md-editor.is-toolbar-expanded :deep(.md-editor-toolbar-wrapper) {
    overflow-x: hidden;
    padding-inline-end: 34px;
  }

  .vue3-md-editor.is-toolbar-expanded :deep(.md-editor-toolbar) {
    flex-wrap: wrap;
    justify-content: flex-start;
  }

  /* 分组 div 不参与布局，全部工具进入同一条换行流，避免右侧分组整体独占一行 */
  .vue3-md-editor.is-toolbar-expanded :deep(.md-editor-toolbar-left),
  .vue3-md-editor.is-toolbar-expanded :deep(.md-editor-toolbar-right) {
    display: contents;
  }

  /* 换行后行尾悬挂的分隔线视觉突兀，展开态隐藏 */
  .vue3-md-editor.is-toolbar-expanded :deep(.md-editor-divider) {
    display: none;
  }
}
</style>
