import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import { createArticle, loadArticles, removeArticle, saveArticle, type Article } from '@/utils/db'
import { deriveTitle } from '@/utils/markdown'

const SAVE_DELAY = 500

const WELCOME_MARKDOWN = [
  '# 欢迎使用 mdloom',
  '',
  '左侧编辑 Markdown，右侧实时预览微信公众号排版效果。',
  '',
  '## 功能特性',
  '',
  '- 实时预览与公众号内联样式',
  '- 一键复制富文本到公众号后台',
  '- 500ms 防抖自动保存到浏览器本地',
  '',
  '> 所有内容仅保存在你的浏览器中，无需登录。',
  '',
  '```js',
  "console.log('Hello mdloom')",
  '```',
].join('\n')

export const useArticleStore = defineStore('article', () => {
  const articles = shallowRef<Article[]>([])
  const currentId = shallowRef<string | null>(null)
  const ready = shallowRef(false)
  const saving = shallowRef(false)

  let saveTimer: ReturnType<typeof setTimeout> | undefined
  let pendingId: string | null = null

  const currentArticle = computed(
    () => articles.value.find((article) => article.id === currentId.value) ?? null,
  )
  const title = computed(() => currentArticle.value?.title ?? '')
  const displayTitle = computed(() => {
    const article = currentArticle.value
    if (!article) return ''
    return article.title || deriveTitle(article.content) || '未命名文章'
  })
  const content = computed(() => currentArticle.value?.content ?? '')

  function scheduleSave(id: string): void {
    pendingId = id
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      void flush()
    }, SAVE_DELAY)
  }

  function patchCurrent(patch: Partial<Pick<Article, 'title' | 'content'>>): void {
    const id = currentId.value
    if (!id) return
    articles.value = articles.value.map((article) =>
      article.id === id ? { ...article, ...patch, updatedAt: Date.now() } : article,
    )
    scheduleSave(id)
  }

  async function flush(): Promise<void> {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = undefined
    }
    const id = pendingId
    pendingId = null
    const article = id ? articles.value.find((item) => item.id === id) : undefined
    if (!article) return

    saving.value = true
    try {
      await saveArticle(article)
    } finally {
      saving.value = false
    }
  }

  async function load(): Promise<void> {
    let list = await loadArticles()
    if (list.length === 0) {
      const welcome = createArticle(WELCOME_MARKDOWN)
      await saveArticle(welcome)
      list = [welcome]
    }
    articles.value = list
    currentId.value = list[0]?.id ?? null
    ready.value = true
  }

  async function create(): Promise<void> {
    await flush()
    const article = createArticle()
    articles.value = [article, ...articles.value]
    currentId.value = article.id
    await saveArticle(article)
  }

  function select(id: string): void {
    if (id === currentId.value) return
    void flush()
    currentId.value = id
  }

  async function remove(id: string): Promise<void> {
    if (pendingId === id) {
      pendingId = null
      if (saveTimer) clearTimeout(saveTimer)
    }
    await removeArticle(id)
    articles.value = articles.value.filter((article) => article.id !== id)
    if (currentId.value === id) currentId.value = articles.value[0]?.id ?? null
  }

  async function rename(id: string, title: string): Promise<void> {
    const next = title.trim() || '未命名文章'
    articles.value = articles.value.map((article) =>
      article.id === id ? { ...article, title: next, updatedAt: Date.now() } : article,
    )
    const article = articles.value.find((item) => item.id === id)
    if (article) await saveArticle(article)
  }

  async function importMarkdown(name: string, text: string): Promise<void> {
    await flush()
    const article = createArticle(text)
    article.title =
      name
        .replace(/\.(md|markdown|txt)$/i, '')
        .trim()
        .slice(0, 20) ||
      deriveTitle(text) ||
      '未命名文章'
    articles.value = [article, ...articles.value]
    currentId.value = article.id
    await saveArticle(article)
  }

  return {
    articles,
    currentId,
    ready,
    saving,
    currentArticle,
    title,
    displayTitle,
    content,
    load,
    create,
    select,
    remove,
    rename,
    importMarkdown,
    flush,
    updateTitle: (value: string) => patchCurrent({ title: value }),
    updateContent: (value: string) => patchCurrent({ content: value }),
  }
})
