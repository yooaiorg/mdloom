<script setup lang="ts">
import { shallowRef } from 'vue'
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
}>()

const renameTarget = shallowRef<Article | null>(null)
const renameOpen = shallowRef(false)
const renameValue = shallowRef('')
// 全部行共享一个打开状态，保证同时只有一个操作菜单
const openMenuId = shallowRef<string | null>(null)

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
      emit('select', article.id)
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
  <div class="article-list">
    <VanCell
      v-for="article in articles"
      :key="article.id"
      clickable
      :class="{ active: article.id === currentId }"
      @click="emit('select', article.id)"
    >
      <template #title>
        <span class="article-title">{{ displayTitle(article) }}</span>
      </template>
      <template #label>
        <span class="article-time">{{ formatTime(article.updatedAt) }}</span>
      </template>
      <template #right-icon>
        <span class="more-wrap" @click.stop>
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
}

.article-list :deep(.van-cell) {
  position: relative;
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

.article-list :deep(.van-cell.active) {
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

.article-title {
  display: block;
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
