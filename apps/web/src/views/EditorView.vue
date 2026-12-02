<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import { showConfirmDialog, showToast } from 'vant'
import type { PopoverAction } from 'vant'
import ArticleList from '@/components/ArticleList.vue'
import EditorModeTabs from '@/components/EditorModeTabs.vue'
import Vue3MdEditor from '@/components/Vue3MdEditor.vue'
import WechatPreview from '@/components/WechatPreview.vue'
import { useArticleStore } from '@/stores/article'
import type { Article } from '@/utils/db'
import { deriveTitle } from '@/utils/markdown'
import { isWechatThemeName, type WechatThemeName } from '@/utils/wechat-themes'

const SIDEBAR_KEY = 'mdloom:sidebar-collapsed'
const THEME_KEY = 'mdloom:theme'
const MODE_KEY = 'mdloom:editor-mode'
const SCROLL_SYNC_KEY = 'mdloom:sync-scroll'
const WECHAT_THEME_KEY = 'mdloom:wechat-theme'

const THEME_OPTIONS = [
  { value: 'paper', label: '护眼米' },
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
] as const

type ThemeName = (typeof THEME_OPTIONS)[number]['value']
type EditorMode = 'default' | 'wechat'

const store = useArticleStore()
const storedTheme = localStorage.getItem(THEME_KEY)
const theme = shallowRef<ThemeName>(
  storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : 'paper',
)
const articleListOpen = shallowRef(false)
const actionSheetOpen = shallowRef(false)
const sidebarCollapsed = shallowRef(localStorage.getItem(SIDEBAR_KEY) === '1')
const editorMode = shallowRef<EditorMode>(
  localStorage.getItem(MODE_KEY) === 'wechat' ? 'wechat' : 'default',
)
const syncScroll = shallowRef(localStorage.getItem(SCROLL_SYNC_KEY) !== '0')
const storedWechatTheme = localStorage.getItem(WECHAT_THEME_KEY)
const wechatTheme = shallowRef<WechatThemeName>(
  isWechatThemeName(storedWechatTheme) ? storedWechatTheme : 'default',
)
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const editorRef = useTemplateRef<InstanceType<typeof Vue3MdEditor>>('editorRef')
const previewRef = useTemplateRef<InstanceType<typeof WechatPreview>>('previewRef')

const editorContent = computed({
  get: () => store.content,
  set: (value: string) => store.updateContent(value),
})
const wordCount = computed(() => store.content.length)
const displayTitle = computed(() => store.displayTitle)
const editorTheme = computed(() => (theme.value === 'dark' ? 'dark' : 'light'))
const themeLabel = computed(
  () => THEME_OPTIONS.find((item) => item.value === theme.value)?.label ?? '',
)
const modeLabel = computed(() => (editorMode.value === 'wechat' ? '公众号' : '默认'))

const themeActions = computed(() =>
  THEME_OPTIONS.map((item) => ({
    text: item.label,
    icon: item.value === theme.value ? 'success' : undefined,
  })),
)

const mobileActions = computed(() => [
  { name: '导入 Markdown', icon: 'down', callback: () => fileInput.value?.click() },
  {
    name: `主题：${themeLabel.value}（点击切换）`,
    icon: 'bulb-o',
    callback: cycleTheme,
  },
  {
    name: `编辑模式：${modeLabel.value}（点击切换）`,
    icon: 'edit',
    callback: cycleEditorMode,
  },
])

watch(
  theme,
  (value) => {
    document.documentElement.dataset.theme = value
    localStorage.setItem(THEME_KEY, value)
  },
  { immediate: true },
)

watch(sidebarCollapsed, (value) => {
  localStorage.setItem(SIDEBAR_KEY, value ? '1' : '0')
})

watch(editorMode, (value) => {
  localStorage.setItem(MODE_KEY, value)
})

watch(syncScroll, (value) => {
  localStorage.setItem(SCROLL_SYNC_KEY, value ? '1' : '0')
})

watch(wechatTheme, (value) => {
  localStorage.setItem(WECHAT_THEME_KEY, value)
})

function handleThemeSelect(action: PopoverAction): void {
  const found = THEME_OPTIONS.find((item) => item.label === action.text)
  if (found) theme.value = found.value
}

function cycleTheme(): void {
  const index = THEME_OPTIONS.findIndex((item) => item.value === theme.value)
  theme.value = THEME_OPTIONS[(index + 1) % THEME_OPTIONS.length]!.value
}

function cycleEditorMode(): void {
  editorMode.value = editorMode.value === 'default' ? 'wechat' : 'default'
}

let editorScroller: HTMLElement | null = null
let previewScroller: HTMLElement | null = null
let syncFrame = 0
let syncUnlockFrame = 0
let syncSource: HTMLElement | null = null
let syncTarget: HTMLElement | null = null
let echoTarget: HTMLElement | null = null

function scrollRatio(element: HTMLElement): number {
  const max = element.scrollHeight - element.clientHeight
  return max > 0 ? element.scrollTop / max : 0
}

function applyScrollRatio(element: HTMLElement, ratio: number): void {
  const max = element.scrollHeight - element.clientHeight
  const next = Math.round(Math.max(0, Math.min(1, ratio)) * max)
  if (Math.abs(element.scrollTop - next) < 1) return
  element.scrollTop = next
}

function cancelScrollSync(): void {
  if (syncFrame) cancelAnimationFrame(syncFrame)
  if (syncUnlockFrame) cancelAnimationFrame(syncUnlockFrame)
  syncFrame = 0
  syncUnlockFrame = 0
  syncSource = null
  syncTarget = null
  echoTarget = null
}

function scheduleScrollSync(source: HTMLElement, target: HTMLElement): void {
  syncSource = source
  syncTarget = target
  if (syncFrame) return

  syncFrame = requestAnimationFrame(() => {
    syncFrame = 0
    const from = syncSource
    const to = syncTarget
    syncSource = null
    syncTarget = null
    if (!syncScroll.value || !from || !to) return

    applyScrollRatio(to, scrollRatio(from))

    // 程序化设置 scrollTop 也会触发目标 scroll 事件，只屏蔽这一帧的回显，
    // 避免像固定时长锁那样让连续滚动停止同步。
    echoTarget = to
    if (syncUnlockFrame) cancelAnimationFrame(syncUnlockFrame)
    syncUnlockFrame = requestAnimationFrame(() => {
      syncUnlockFrame = 0
      echoTarget = null
    })
  })
}

function handleEditorScroll(): void {
  if (echoTarget === editorScroller) return
  if (!syncScroll.value || !editorScroller || !previewScroller) return
  scheduleScrollSync(editorScroller, previewScroller)
}

function handlePreviewScroll(): void {
  if (echoTarget === previewScroller) return
  if (!syncScroll.value || !editorScroller || !previewScroller) return
  scheduleScrollSync(previewScroller, editorScroller)
}

async function bindScrollers(): Promise<void> {
  await nextTick()
  cancelScrollSync()
  editorScroller?.removeEventListener('scroll', handleEditorScroll)
  previewScroller?.removeEventListener('scroll', handlePreviewScroll)
  editorScroller = editorMode.value === 'wechat' ? (editorRef.value?.getScroller() ?? null) : null
  previewScroller = previewRef.value?.getScroller() ?? null
  editorScroller?.addEventListener('scroll', handleEditorScroll, { passive: true })
  previewScroller?.addEventListener('scroll', handlePreviewScroll, { passive: true })
}

function handlePreviewJump(line: number): void {
  editorRef.value?.scrollToLine(line)
}

watch(
  [() => store.ready, editorMode],
  () => {
    void bindScrollers()
  },
  { immediate: true },
)

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

onMounted(() => {
  store.load().catch((error: unknown) => showToast(`加载失败：${errorMessage(error)}`))
})

onBeforeUnmount(() => {
  editorScroller?.removeEventListener('scroll', handleEditorScroll)
  previewScroller?.removeEventListener('scroll', handlePreviewScroll)
  cancelScrollSync()
  void store.flush()
  delete document.documentElement.dataset.theme
})

async function handleNew(): Promise<void> {
  await store.create()
  articleListOpen.value = false
  showToast('已新建文章')
}

function handleSave(): void {
  void store.flush().then(() => showToast('已保存到本地'))
}

function selectArticle(id: string): void {
  store.select(id)
  articleListOpen.value = false
}

async function handleRename(id: string, title: string): Promise<void> {
  await store.rename(id, title)
  showToast('已重命名')
}

async function handleImport(): Promise<void> {
  const file = fileInput.value?.files?.[0]
  if (!file) return
  try {
    await store.importMarkdown(file.name, await file.text())
    showToast(`已导入 ${file.name}`)
  } catch (error) {
    showToast(`导入失败：${errorMessage(error)}`)
  } finally {
    if (fileInput.value) fileInput.value.value = ''
  }
}

function articleTitle(article: Article): string {
  return article.title || deriveTitle(article.content) || '未命名文章'
}

function safeFilename(title: string): string {
  return title.replace(/[\\/:*?"<>|]/g, '_').trim() || '未命名文章'
}

function downloadMarkdown(filename: string, markdown: string): void {
  const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

function handleExport(id?: string): void {
  const article = id ? store.articles.find((item) => item.id === id) : store.currentArticle
  if (!article) return
  downloadMarkdown(`${safeFilename(articleTitle(article))}.md`, article.content)
  showToast('已导出 Markdown 文件')
}

function handleBatchExport(ids: string[]): void {
  const picked = store.articles.filter((article) => ids.includes(article.id))
  if (!picked.length) return
  for (const article of picked) {
    downloadMarkdown(`${safeFilename(articleTitle(article))}.md`, article.content)
  }
  showToast(`已导出 ${picked.length} 个 Markdown 文件`)
}

async function handleDelete(id: string): Promise<void> {
  try {
    await showConfirmDialog({
      title: '删除文章',
      message: '确定删除这篇文章吗？此操作不可撤销。',
    })
  } catch {
    return
  }
  await store.remove(id)
  showToast('已删除')
}

async function handleBatchRemove(ids: string[]): Promise<void> {
  if (!ids.length) return
  try {
    await showConfirmDialog({
      title: '批量删除文章',
      message: `确定删除选中的 ${ids.length} 篇文章吗？此操作不可撤销。`,
    })
  } catch {
    return
  }
  for (const id of ids) await store.remove(id)
  showToast(`已删除 ${ids.length} 篇文章`)
}
</script>

<template>
  <div class="workspace">
    <header class="topbar desktop-only enter-a">
      <div class="brand-block">
        <img class="brand-logo" src="/logo.png" alt="mdloom" />
        <span class="brand-name">Mdloom</span>
      </div>
      <span class="doc-title" :title="displayTitle">{{ displayTitle }}</span>
      <span class="save-pill" :class="{ 'is-saving': store.saving }">
        <i class="save-dot" />
        {{ store.saving ? '保存中' : '已保存' }}
      </span>
      <span class="divider" />
      <EditorModeTabs v-model="editorMode" />
      <VanPopover
        placement="bottom-end"
        teleport="body"
        trigger="click"
        :actions="themeActions"
        @select="handleThemeSelect"
      >
        <template #reference>
          <VanButton size="small" plain class="tool-button">
            <VanIcon name="bulb-o" class="tool-icon" />主题
          </VanButton>
        </template>
      </VanPopover>
      <a
        class="repo-link"
        href="https://github.com/yooaiorg/mdloom"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="GitHub 仓库"
        title="GitHub 仓库"
      >
        <svg viewBox="0 0 16 16" width="24" height="24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"
          />
        </svg>
      </a>
    </header>

    <VanNavBar class="mobile-nav mobile-only">
      <template #left>
        <div class="nav-brand">
          <img class="nav-logo" src="/logo.png" alt="mdloom" />
        </div>
      </template>
      <template #title>
        <EditorModeTabs v-model="editorMode" />
      </template>
      <template #right>
        <VanButton class="nav-more-button" size="mini" @click="actionSheetOpen = true">
          <VanIcon name="ellipsis" size="20" />
        </VanButton>
      </template>
    </VanNavBar>

    <div class="mobile-title-bar mobile-only">
      <button
        class="icon-button"
        type="button"
        aria-label="打开文章列表"
        @click="articleListOpen = true"
      >
        <VanIcon name="bars" />
      </button>
      <h1 class="mobile-title">{{ displayTitle }}</h1>
      <span class="save-pill" :class="{ 'is-saving': store.saving }">
        <i class="save-dot" />
        {{ store.saving ? '保存中' : '已保存' }} · {{ wordCount }} 字
      </span>
    </div>

    <div v-if="!store.ready" class="placeholder">
      <VanLoading size="24px">正在读取本地文章…</VanLoading>
    </div>

    <div v-else-if="!store.currentId" class="placeholder">
      <VanEmpty image="search" description="还没有文章" />
      <VanButton type="primary" size="small" @click="handleNew">新建文章</VanButton>
    </div>

    <div v-else class="body" :class="{ 'is-sidebar-collapsed': sidebarCollapsed }">
      <aside class="sidebar desktop-only enter-b" :class="{ 'is-collapsed': sidebarCollapsed }">
        <div class="sidebar-head">
          <span v-show="!sidebarCollapsed" class="sidebar-label">
            文章列表
            <em class="count-badge">{{ store.articles.length }}</em>
          </span>
          <button
            class="icon-button"
            type="button"
            :aria-label="sidebarCollapsed ? '展开文章列表' : '收起文章列表'"
            :title="sidebarCollapsed ? '展开文章列表' : '收起文章列表'"
            @click="sidebarCollapsed = !sidebarCollapsed"
          >
            <VanIcon :name="sidebarCollapsed ? 'arrow' : 'arrow-left'" />
          </button>
        </div>

        <div class="actions-row">
          <VanButton plain class="import-button" @click="fileInput?.click()">
            <VanIcon name="down" />
            <span v-show="!sidebarCollapsed" class="new-article-text">导入</span>
          </VanButton>
          <VanButton block type="primary" class="new-article-button" @click="handleNew">
            <VanIcon name="plus" />
            <span v-show="!sidebarCollapsed" class="new-article-text">新建文章</span>
          </VanButton>
        </div>

        <ArticleList
          v-show="!sidebarCollapsed"
          :articles="store.articles"
          :current-id="store.currentId"
          @select="selectArticle"
          @remove="handleDelete"
          @rename="handleRename"
          @export="handleExport"
          @batch-remove="handleBatchRemove"
          @batch-export="handleBatchExport"
        />
      </aside>

      <main class="editor-pane enter-b" :class="{ 'is-wechat-mode': editorMode === 'wechat' }">
        <div class="editor-column">
          <Vue3MdEditor
            ref="editorRef"
            v-model="editorContent"
            :theme="editorTheme"
            :mode="editorMode"
            @save="handleSave"
          />
        </div>
        <WechatPreview
          v-if="editorMode === 'wechat'"
          ref="previewRef"
          v-model:sync-scroll="syncScroll"
          v-model:theme="wechatTheme"
          :content="store.content"
          @jump="handlePreviewJump"
        />
      </main>
    </div>

    <VanPopup v-model:show="articleListOpen" position="left" class="article-popup">
      <div class="drawer">
        <div class="drawer-head">
          <div class="drawer-head-left">
            <span class="drawer-title">文章列表</span>
            <em class="count-badge">{{ store.articles.length }}</em>
          </div>
          <button
            class="icon-button"
            type="button"
            aria-label="关闭文章列表"
            @click="articleListOpen = false"
          >
            <VanIcon name="cross" />
          </button>
        </div>
        <div class="actions-row">
          <VanButton plain class="import-button" @click="fileInput?.click()">
            <VanIcon name="down" />
            <span class="new-article-text">导入</span>
          </VanButton>
          <VanButton block type="primary" class="new-article-button" @click="handleNew">
            <VanIcon name="plus" />
            <span class="new-article-text">新建文章</span>
          </VanButton>
        </div>
        <div class="drawer-list">
          <ArticleList
            :articles="store.articles"
            :current-id="store.currentId"
            @select="selectArticle"
            @remove="handleDelete"
            @rename="handleRename"
            @export="handleExport"
            @batch-remove="handleBatchRemove"
            @batch-export="handleBatchExport"
          />
        </div>
      </div>
    </VanPopup>

    <VanActionSheet
      v-model:show="actionSheetOpen"
      class="action-sheet"
      :actions="mobileActions"
      cancel-text="取消"
      close-on-click-action
    />

    <input
      ref="fileInput"
      class="visually-hidden"
      type="file"
      accept=".md,.markdown,.txt,text/markdown,text/plain"
      @change="handleImport"
    />
  </div>
</template>

<style scoped>
.workspace {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
}

.topbar {
  display: flex;
  flex: 0 0 60px;
  align-items: center;
  gap: 9px;
  padding: 0 20px;
  border-bottom: 1px solid var(--line);
  background: var(--paper-raised);
}

.brand-block {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-right: 6px;
}

.brand-logo {
  width: 30px;
  height: 30px;
  border-radius: 7px;
  object-fit: contain;
  background: var(--paper-raised);
}

.brand-name {
  font-family: var(--font-display);
  font-size: 20px;
  letter-spacing: 0.02em;
  color: var(--ink);
}

.doc-title {
  max-width: 24vw;
  overflow: hidden;
  font-size: 13px;
  color: var(--ink-soft);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.save-pill {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--line);
  border-radius: 999px;
  font-size: 11px;
  color: var(--ink-soft);
  white-space: nowrap;
}

.save-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}

.save-pill.is-saving .save-dot {
  animation: pulse 900ms ease-in-out infinite;
}

@keyframes pulse {
  50% {
    opacity: 0.25;
  }
}

.divider {
  flex: 1;
}

.tool-icon {
  margin-right: 4px;
  font-size: 15px !important;
}

.repo-link {
  display: inline-flex;
  align-items: center;
  color: var(--ink-faint);
  transition: color 160ms ease;
}

.repo-link:hover {
  color: var(--ink);
}

.repo-link:focus-visible {
  border-radius: 4px;
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-logo {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  object-fit: contain;
}

.nav-more-button {
  width: 34px;
  height: 34px;
  padding: 0;
  border: none;
  color: var(--ink-soft);
  background: transparent;
}

.action-sheet {
  --van-action-sheet-cancel-padding-color: var(--paper-raised);
}

.mobile-nav :deep(.van-nav-bar__title) {
  max-width: none;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.placeholder {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: var(--ink-soft);
}

.body {
  --sidebar-w: 236px;
  display: grid;
  flex: 1;
  grid-template-columns: var(--sidebar-w) minmax(0, 1fr);
  min-height: 0;
  transition: grid-template-columns 220ms ease;
}

.body.is-sidebar-collapsed {
  --sidebar-w: 62px;
}

.sidebar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  padding: 16px 12px;
  border-right: 1px solid var(--line);
  background: var(--paper-raised);
}

.sidebar.is-collapsed {
  align-items: center;
  gap: 10px;
  padding: 16px 10px;
}

.sidebar-head {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 26px;
  padding: 0 2px 0 4px;
}

.sidebar.is-collapsed .sidebar-head {
  justify-content: center;
  padding: 0;
}

.sidebar-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-display);
  font-size: 12px;
  letter-spacing: 0.14em;
  color: var(--ink-soft);
}

.count-badge {
  padding: 1px 7px;
  border-radius: 999px;
  font-family: var(--font-body);
  font-size: 11px;
  font-style: normal;
  letter-spacing: 0;
  color: var(--accent);
  background: var(--accent-wash);
}

.icon-button {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  color: var(--ink-faint);
  background: transparent;
  cursor: pointer;
  transition:
    background 160ms ease,
    color 160ms ease;
}

.icon-button:hover {
  color: var(--ink);
  background: var(--paper-sunk);
}

.icon-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.actions-row {
  display: flex;
  flex: 0 0 auto;
  gap: 8px;
}

.import-button {
  flex: 0 0 auto;
  height: 38px;
  padding: 0 12px;
  border-radius: 8px;
  font-size: 13px;
}

.new-article-button {
  height: 38px;
  border-radius: 8px;
  font-size: 13px;
  letter-spacing: 0.04em;
  padding: 0;
}

.actions-row .new-article-button {
  flex: 1;
  min-width: 0;
}

.sidebar.is-collapsed .actions-row .new-article-button {
  flex: 0 0 auto;
}

.new-article-text {
  margin-left: 6px;
}

.sidebar.is-collapsed .actions-row {
  flex-direction: column;
  gap: 10px;
}

.sidebar.is-collapsed .import-button,
.sidebar.is-collapsed .new-article-button {
  width: 40px;
  height: 40px;
  padding: 0;
}

.sidebar.is-collapsed .new-article-text {
  display: none;
}

.sidebar :deep(.article-list)::-webkit-scrollbar {
  width: 6px;
}

.sidebar :deep(.article-list)::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--line);
}

.editor-pane {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  padding: 14px;
  background: var(--paper-raised);
}

.editor-pane.is-wechat-mode {
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr);
  gap: 14px;
}

.editor-column {
  min-width: 0;
  min-height: 0;
}

.article-popup {
  width: 66.67vw;
  height: 100dvh;
  max-height: 100dvh;
  background: var(--paper-raised);
}

.drawer {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
  padding: 18px 14px;
}

.drawer-head {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 2px;
}

.drawer-head-left {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-display);
  font-size: 14px;
  letter-spacing: 0.12em;
  color: var(--ink-soft);
}

.drawer-list {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.mobile-nav,
.mobile-title-bar {
  display: none;
}

@media (max-width: 1180px) {
  .body {
    --sidebar-w: 204px;
  }
}

/* 手机：单栏，抽屉代替侧栏 */
@media (max-width: 767px) {
  .desktop-only {
    display: none;
  }

  .mobile-nav {
    display: block;
    flex: 0 0 auto;
    --van-nav-bar-background: var(--paper-raised);
    --van-nav-bar-title-text-color: var(--ink);
    border-bottom: 1px solid var(--line);
  }

  .mobile-title-bar {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
    background: var(--paper-raised);
  }

  .mobile-title {
    flex: 1;
    min-width: 0;
    margin: 0;
    overflow: hidden;
    font-family: var(--font-display);
    font-size: 15px;
    font-weight: 600;
    color: var(--ink);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .body,
  .body.is-sidebar-collapsed {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }

  .editor-pane {
    padding: 6px;
  }

  .editor-pane.is-wechat-mode {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
    gap: 6px;
  }
}
</style>
