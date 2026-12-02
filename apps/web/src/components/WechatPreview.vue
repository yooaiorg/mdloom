<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, useTemplateRef } from 'vue'
import { showToast } from 'vant'
import { copyWechatHtml, renderWechatHtml } from '@/utils/markdown'
import { getWechatTheme, WECHAT_THEME_OPTIONS, type WechatThemeName } from '@/utils/wechat-themes'

const props = defineProps<{ content: string }>()
const emit = defineEmits<{ jump: [line: number] }>()
const syncScroll = defineModel<boolean>('syncScroll', { default: true })
const theme = defineModel<WechatThemeName>('theme', { default: 'default' })
const bodyRef = useTemplateRef<HTMLDivElement>('bodyRef')

const html = computed(() => renderWechatHtml(props.content, theme.value, { keepLineMapping: true }))
const articleStyle = computed(() => ({ backgroundColor: getWechatTheme(theme.value).surface }))

function handleClick(event: MouseEvent): void {
  const target = event.target
  if (!(target instanceof Element)) return
  const source = target.closest<HTMLElement>('[data-md-line]')
  if (!source) return
  const line = Number(source.dataset.mdLine)
  if (Number.isFinite(line)) emit('jump', line)
}

function getScroller(): HTMLElement | null {
  return bodyRef.value
}

function scrollToRatio(ratio: number): void {
  const scroller = bodyRef.value
  if (!scroller) return
  const max = scroller.scrollHeight - scroller.clientHeight
  scroller.scrollTop = Math.max(0, Math.min(1, ratio)) * max
}

defineExpose({ getScroller, scrollToRatio })

const copied = shallowRef(false)
let copiedTimer = 0

async function handleCopy(): Promise<void> {
  try {
    await copyWechatHtml(props.content, theme.value)
    copied.value = true
    window.clearTimeout(copiedTimer)
    copiedTimer = window.setTimeout(() => {
      copied.value = false
    }, 1600)
  } catch {
    showToast('复制失败，请检查浏览器剪贴板权限')
  }
}

onBeforeUnmount(() => {
  window.clearTimeout(copiedTimer)
})
</script>

<template>
  <section class="wechat-preview">
    <div class="preview-head">
      <span class="preview-title">公众号预览</span>
      <div class="preview-controls">
        <div class="theme-switch" role="group" aria-label="预览主题">
          <button
            v-for="option in WECHAT_THEME_OPTIONS"
            :key="option.value"
            class="theme-option"
            :class="{ 'is-active': theme === option.value }"
            type="button"
            :aria-pressed="theme === option.value"
            @click="theme = option.value"
          >
            {{ option.label }}
          </button>
        </div>
        <label class="sync-toggle">
          <input v-model="syncScroll" type="checkbox" />
          同步滚动
        </label>
        <button class="copy-button" type="button" @click="handleCopy">
          {{ copied ? '已复制' : '复制到公众号' }}
        </button>
      </div>
    </div>
    <div ref="bodyRef" class="preview-body" @click="handleClick">
      <article v-if="html" class="wechat-article" :style="articleStyle" v-html="html" />
      <div v-else class="preview-empty">开始写作，这里会实时显示公众号排版效果</div>
    </div>
  </section>
</template>

<style scoped>
.wechat-preview {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--paper-raised);
}

.preview-head {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 38px;
  padding: 0 14px;
  border-bottom: 1px solid var(--line);
  background: var(--paper-raised);
}

.preview-title {
  flex: 0 0 auto;
  font-family: var(--font-display);
  font-size: 13px;
  letter-spacing: 0.08em;
  color: var(--ink);
  white-space: nowrap;
}

.sync-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--ink-soft);
  white-space: nowrap;
  cursor: pointer;
}

.sync-toggle input {
  width: 14px;
  height: 14px;
  margin: 0;
  accent-color: var(--accent);
  cursor: pointer;
}

.preview-controls {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  min-width: 0;
  gap: 12px;
}

.theme-switch {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--line);
  border-radius: 7px;
  background: var(--paper-sunk);
}

.theme-option {
  min-width: 34px;
  padding: 2px 6px;
  border: 0;
  border-radius: 5px;
  font-size: 11px;
  line-height: 16px;
  color: var(--ink-soft);
  background: transparent;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 160ms ease,
    color 160ms ease;
}

.theme-option:hover {
  color: var(--ink);
}

.theme-option.is-active {
  color: var(--accent-strong);
  background: var(--paper-raised);
  box-shadow: 0 1px 3px rgb(0 0 0 / 8%);
}

.theme-option:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.copy-button {
  padding: 4px 10px;
  border: 1px solid var(--accent);
  border-radius: 6px;
  font-size: 12px;
  line-height: 16px;
  color: var(--accent-strong);
  background: var(--accent-wash);
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 160ms ease,
    color 160ms ease;
}

.copy-button:hover {
  color: #ffffff;
  background: var(--accent);
}

.copy-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.preview-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 12px;
  background: var(--paper-raised);
}

.preview-empty {
  padding: 32px 16px;
  font-size: 14px;
  line-height: 1.75;
  color: var(--ink-faint);
  text-align: center;
}

/* 正文样式由主题模块内联生成，这里只负责预览容器的版式。 */
.wechat-article {
  max-width: 480px;
  margin: 0 auto;
  padding: 8px 20px 32px;
  border-radius: 6px;
  min-height: 100%;
}

@media (max-width: 1180px) {
  .preview-head {
    padding: 6px 14px;
  }

  .preview-title {
    display: none;
  }
}

@media (max-width: 767px) {
  .preview-head {
    flex-wrap: wrap;
    padding: 6px 10px;
  }

  .sync-toggle {
    font-size: 11px;
  }

  .preview-controls {
    flex: 1;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }

  .copy-button {
    padding: 3px 7px;
    font-size: 11px;
  }

  .wechat-article {
    padding: 8px 16px 24px;
  }
}
</style>
