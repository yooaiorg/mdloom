<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import { showToast } from 'vant'
import type { PopoverAction } from 'vant'
import type { Article } from '@/utils/db'
import { deriveTitle } from '@/utils/markdown'

const props = defineProps<{
  articles: Article[]
  currentId: string | null
}>()

const emit = defineEmits<{
  select: [id: string]
  remove: [id: string]
  rename: [id: string, title: string]
  export: [id: string]
  'batch-remove': [ids: string[]]
  'batch-export': [ids: string[]]
}>()

const renameTarget = shallowRef<Article | null>(null)
const renameOpen = shallowRef(false)
const renameValue = shallowRef('')
// 全部行共享一个打开状态，保证同时只有一个操作菜单
const openMenuId = shallowRef<string | null>(null)
const query = shallowRef('')
const manageMode = shallowRef(false)
const selectedIds = shallowRef<string[]>([])
const listRef = useTemplateRef<HTMLDivElement>('listRef')

const filteredArticles = computed(() => {
  const keyword = query.value.trim().toLocaleLowerCase()
  if (!keyword) return props.articles
  return props.articles.filter(
    (article) =>
      displayTitle(article).toLocaleLowerCase().includes(keyword) ||
      article.content.toLocaleLowerCase().includes(keyword),
  )
})

const allFilteredSelected = computed(
  () =>
    filteredArticles.value.length > 0 &&
    filteredArticles.value.every((article) => selectedIds.value.includes(article.id)),
)

watch(
  () => props.articles,
  (articles) => {
    const ids = new Set(articles.map((article) => article.id))
    selectedIds.value = selectedIds.value.filter((id) => ids.has(id))
  },
)

function isSelected(id: string): boolean {
  return selectedIds.value.includes(id)
}

function toggleSelected(id: string): void {
  selectedIds.value = isSelected(id)
    ? selectedIds.value.filter((item) => item !== id)
    : [...selectedIds.value, id]
}

function toggleSelectAll(): void {
  selectedIds.value = allFilteredSelected.value
    ? selectedIds.value.filter((id) => !filteredArticles.value.some((article) => article.id === id))
    : [...new Set([...selectedIds.value, ...filteredArticles.value.map((article) => article.id)])]
}

function toggleManageMode(): void {
  manageMode.value = !manageMode.value
  if (!manageMode.value) selectedIds.value = []
}

function selectArticle(id: string): void {
  emit('select', id)
  listRef.value?.scrollTo({ top: 0 })
}

function handleRowClick(article: Article): void {
  if (manageMode.value) toggleSelected(article.id)
  else selectArticle(article.id)
}

function handleBatchExport(): void {
  if (!selectedIds.value.length) return
  emit('batch-export', [...selectedIds.value])
}

function handleBatchRemove(): void {
  if (!selectedIds.value.length) return
  emit('batch-remove', [...selectedIds.value])
}

function displayTitle(article: Article): string {
  return article.title || deriveTitle(article.content) || '未命名文章'
}

function rowActions(article: Article): PopoverAction[] {
  return [
    { text: '编辑', icon: 'edit', disabled: article.id === props.currentId },
    { text: '重命名', icon: 'font' },
    { text: '导出Markdown', icon: 'share-o' },
    { text: '删除', icon: 'delete-o', color: '#b4402a' },
  ]
}

function handleAction(article: Article, action: PopoverAction): void {
  switch (action.text) {
    case '编辑':
      selectArticle(article.id)
      break
    case '重命名':
      renameTarget.value = article
      renameValue.value = displayTitle(article)
      renameOpen.value = true
      break
    case '导出Markdown':
      emit('export', article.id)
      break
    case '删除':
      emit('remove', article.id)
      break
  }
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  if (date.toDateString() === now.toDateString()) return `今天 ${time}`
  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getMonth() + 1} 月 ${date.getDate()} 日 ${time}`
  }
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`
}

function handleBeforeClose(action: string): boolean {
  if (action !== 'confirm') return true
  const title = renameValue.value.trim()
  if (!title) {
    showToast('标题不能为空')
    return false
  }
  const id = renameTarget.value?.id
  if (id) emit('rename', id, title)
  return true
}
</script>

<template>
  <div ref="listRef" class="article-list">
    <div class="list-toolbar">
      <div class="search-field">
        <VanIcon name="search" class="search-icon" />
        <input
          v-model="query"
          class="search-input"
          type="text"
          placeholder="搜索文章"
          aria-label="搜索文章"
        />
        <button
          v-if="query"
          class="search-clear"
          type="button"
          aria-label="清空搜索"
          @click="query = ''"
        >
          <VanIcon name="clear" />
        </button>
      </div>
      <button
        class="manage-button"
        type="button"
        :aria-pressed="manageMode"
        @click="toggleManageMode"
      >
        {{ manageMode ? '完成' : '管理' }}
      </button>
    </div>

    <VanCell
      v-for="article in filteredArticles"
      :key="article.id"
      clickable
      :class="{
        active: article.id === currentId,
        selected: manageMode && isSelected(article.id),
      }"
      @click="handleRowClick(article)"
    >
      <template #title>
        <div class="title-row">
          <input
            v-if="manageMode"
            class="select-checkbox"
            type="checkbox"
            :checked="isSelected(article.id)"
            :aria-label="`选择 ${displayTitle(article)}`"
            tabindex="-1"
          />
          <span class="article-title">{{ displayTitle(article) }}</span>
        </div>
      </template>
      <template #label>
        <span class="article-time">{{ formatTime(article.updatedAt) }}</span>
      </template>
      <template #right-icon>
        <span v-if="!manageMode" class="more-wrap" @click.stop>
          <VanPopover
            :show="openMenuId === article.id"
            placement="bottom-start"
            teleport="body"
            trigger="manual"
            :actions="rowActions(article)"
            popper-class="article-menu"
            @update:show="(value: boolean) => (openMenuId = value ? article.id : null)"
            @select="
              (action: PopoverAction) => {
                openMenuId = null
                handleAction(article, action)
              }
            "
          >
            <template #reference>
              <button
                class="more-button"
                type="button"
                :aria-label="`${displayTitle(article)} 的操作`"
                @click="openMenuId = openMenuId === article.id ? null : article.id"
              >
                <VanIcon name="ellipsis" />
              </button>
            </template>
          </VanPopover>
        </span>
      </template>
    </VanCell>

    <div v-if="!filteredArticles.length" class="article-empty">
      {{ query ? '没有匹配的文章' : '暂无文章' }}
    </div>

    <div v-if="manageMode" class="batch-bar">
      <span class="batch-count">已选 {{ selectedIds.length }}</span>
      <button
        class="batch-button"
        type="button"
        :disabled="!filteredArticles.length"
        @click="toggleSelectAll"
      >
        {{ allFilteredSelected ? '取消全选' : '全选' }}
      </button>
      <button
        class="batch-button"
        type="button"
        :disabled="!selectedIds.length"
        @click="handleBatchExport"
      >
        导出
      </button>
      <button
        class="batch-button is-danger"
        type="button"
        :disabled="!selectedIds.length"
        @click="handleBatchRemove"
      >
        删除
      </button>
    </div>

    <VanDialog
      v-model:show="renameOpen"
      teleport="body"
      class="rename-dialog"
      title="重命名文章"
      show-cancel-button
      confirm-button-text="保存"
      cancel-button-text="取消"
      :before-close="handleBeforeClose"
    >
      <div class="rename-body">
        <VanField
          v-model="renameValue"
          class="rename-field"
          placeholder="请输入文章标题"
          maxlength="60"
          autofocus
        />
      </div>
    </VanDialog>
  </div>
</template>

<style scoped>
.article-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 2px;
}

.list-toolbar {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
  padding: 2px 2px 6px;
  background: var(--paper-raised);
}

.search-field {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 5px;
  min-width: 0;
  height: 30px;
  padding: 0 7px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--paper);
  transition: border-color 160ms ease;
}

.search-field:focus-within {
  border-color: var(--accent);
}

.search-icon {
  flex: 0 0 auto;
  font-size: 13px;
  color: var(--ink-faint);
}

.search-input {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  outline: none;
  font-size: 12px;
  color: var(--ink);
  background: transparent;
}

.search-input::placeholder {
  color: var(--ink-faint);
}

.search-clear,
.manage-button,
.batch-button {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 6px;
  font-size: 11px;
  color: var(--ink-soft);
  background: transparent;
  cursor: pointer;
}

.search-clear {
  width: 18px;
  height: 18px;
  color: var(--ink-faint);
}

.manage-button {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--line);
  background: var(--paper-raised);
}

.manage-button[aria-pressed='true'] {
  color: var(--accent);
  border-color: var(--accent);
}

.batch-bar {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  padding: 6px 2px;
  border-top: 1px solid var(--line);
  background: var(--paper-raised);
}

.batch-count {
  flex: 1;
  font-size: 11px;
  color: var(--ink-faint);
  white-space: nowrap;
}

.batch-button {
  height: 26px;
  padding: 0 6px;
  border: 1px solid var(--line);
}

.batch-button:hover:not(:disabled) {
  color: var(--accent);
  border-color: var(--accent);
}

.batch-button.is-danger:hover:not(:disabled) {
  color: #b4402a;
  border-color: #b4402a;
}

.batch-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.article-empty {
  padding: 24px 8px;
  font-size: 12px;
  color: var(--ink-faint);
  text-align: center;
}

.article-list :deep(.van-cell) {
  position: relative;
  flex: 0 0 auto;
  margin-bottom: 4px;
  padding: 9px 6px 9px 14px;
  border-radius: 8px;
  background: transparent;
  transition:
    background 180ms ease,
    color 180ms ease;
}

.article-list :deep(.van-cell::after) {
  display: none;
}

.article-list :deep(.van-cell:hover) {
  background: var(--paper-sunk);
}

.article-list :deep(.van-cell.active),
.article-list :deep(.van-cell.selected) {
  background: var(--accent-wash);
}

.article-list :deep(.van-cell.active)::before {
  position: absolute;
  top: 12px;
  bottom: 12px;
  left: 5px;
  width: 3px;
  border-radius: 999px;
  background: var(--accent);
  content: '';
}

.article-list :deep(.van-cell__title) {
  min-width: 0;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.select-checkbox {
  flex: 0 0 auto;
  width: 15px;
  height: 15px;
  margin: 0;
  accent-color: var(--accent);
  cursor: pointer;
}

.article-title {
  display: block;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  color: var(--ink);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.article-list :deep(.van-cell.active) .article-title {
  font-weight: 600;
}

.article-time {
  font-size: 11px;
  color: var(--ink-faint);
}

.more-wrap {
  display: inline-flex;
  align-items: center;
  margin-left: 6px;
}

.more-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  color: var(--ink-faint);
  background: transparent;
  cursor: pointer;
  transition:
    background 160ms ease,
    color 160ms ease;
}

.more-button:hover {
  color: var(--ink);
  background: var(--paper-sunk);
}

.more-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.article-list :deep(.van-cell.active) .more-button {
  color: var(--accent);
}

.rename-dialog :deep(.van-dialog__content) {
  padding: 6px 20px 4px;
}

.rename-body {
  padding: 8px 0;
}

.rename-field {
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--paper);
  transition: border-color 160ms ease;
}

.rename-field:focus-within {
  border-color: var(--accent);
}

.rename-field :deep(.van-field__control) {
  font-size: 14px;
  color: var(--ink);
}
</style>
