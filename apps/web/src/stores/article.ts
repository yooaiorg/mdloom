import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import { createArticle, loadArticles, removeArticle, saveArticle, type Article } from '@/utils/db'
import { deriveTitle } from '@/utils/markdown'

const SAVE_DELAY = 500

const WELCOME_MARKDOWN = [
  '# 欢迎使用 Mdloom',
  '',
  '**Mdloom** 是一款轻量、专注写作的 Markdown 编辑器，支持实时预览与公众号排版。这篇示例文章既是上手指南，也可以直接修改体验。',
  '',
  '## 功能特性',
  '',
  '- **双模式编辑**：默认模式实时预览，公众号模式一键复制富文本',
  '- **自动保存**：停止输入约 500ms 后写入浏览器本地',
  '- **文章管理**：新建、重命名、导入与导出 Markdown 文件',
  '- **主题切换**：浅色 / 纸质 / 深色三种配色',
  '',
  '## Markdown 基础语法',
  '',
  '### 标题',
  '',
  '在行首输入 `#` 加空格创建标题，`#` 的数量决定层级（最多六级）：',
  '',
  '```md',
  '# 一级标题',
  '## 二级标题',
  '### 三级标题',
  '```',
  '',
  '### 强调与段落',
  '',
  '用 `**文字**` 加粗、`*文字*` 斜体、`~~文字~~` 删除线；段落之间空一行即可。',
  '',
  '这是一段**加粗**，这是*斜体*，这是~~删除线~~。',
  '',
  '### 列表',
  '',
  '无序列表用 `-` 或 `*`，有序列表用 `1.`，缩进即可嵌套：',
  '',
  '- 无序列表项一',
  '- 无序列表项二',
  '  - 嵌套项目',
  '',
  '1. 第一步',
  '2. 第二步',
  '',
  '### 引用',
  '',
  '在行首输入 `>` 创建引用块，引用还可以嵌套：',
  '',
  '> 引用常用于提示、摘录或强调重点。',
  '>',
  '> > 这是嵌套引用。',
  '',
  '### 链接与代码',
  '',
  '链接写作 `[文字](地址)`，行内代码用反引号包裹：',
  '',
  '- 示例链接：[Markdown 指南](https://www.markdownguide.org/)',
  "- 行内代码：`const title = 'Mdloom'`",
  '',
  '多行代码块用三个反引号包裹，并标注语言：',
  '',
  '```js',
  'function greet(name) {',
  '  console.log(`Hello, ${name}!`)',
  '}',
  "greet('Mdloom')",
  '```',
  '',
  '### 表格与分割线',
  '',
  '表格用 `|` 分隔单元格，第二行指定对齐方式：',
  '',
  '| 语法 | 作用 | 对齐 |',
  '| :--- | :---: | ---: |',
  '| `#` | 标题 | 左 |',
  '| `-` | 列表 | 居中 |',
  '| `>` | 引用 | 右 |',
  '',
  '---',
  '',
  '## 注意事项',
  '',
  '> **重要**：文章保存在当前浏览器的本地数据库中，不会上传到服务器，也没有账号同步。清理浏览器数据、更换浏览器或设备、使用无痕模式都可能让文章丢失，请定期用文章列表里的「导出 Markdown」功能备份。',
  '',
  '- 自动保存有约 500ms 延迟，关闭页面前请确认右上角显示「已保存」。',
  '- 切换到公众号模式后，请用预览区的「复制到公众号」按钮粘贴富文本；直接复制 Markdown 源码不会保留排版。',
  '- 图片请使用可公开访问的网络地址，本地图片无法随富文本一起复制到公众号。',
  '- 导入 Markdown 会新建文章，不会覆盖当前内容。',
  '',
  '祝写作愉快！',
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

  function nextSortAt(): number {
    const max = articles.value.reduce(
      (value, item) => Math.max(value, item.sortAt ?? item.updatedAt),
      0,
    )
    return Math.max(Date.now(), max + 1)
  }

  async function create(): Promise<void> {
    await flush()
    const article = { ...createArticle(), sortAt: nextSortAt() }
    articles.value = [article, ...articles.value]
    currentId.value = article.id
    await saveArticle(article)
  }

  function select(id: string): void {
    const article = articles.value.find((item) => item.id === id)
    if (!article) return
    if (id !== currentId.value) void flush()
    currentId.value = id
    const moved = { ...article, sortAt: nextSortAt() }
    articles.value = [moved, ...articles.value.filter((item) => item.id !== id)]
    void saveArticle(moved)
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
    const article = { ...createArticle(text), sortAt: nextSortAt() }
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
