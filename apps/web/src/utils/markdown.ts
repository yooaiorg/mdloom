import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js/lib/common'
import DOMPurify from 'dompurify'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const renderer = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
  highlight(code, language) {
    const lang = language ? (language.split(/\s+/)[0] ?? '') : ''
    if (lang && hljs.getLanguage(lang)) {
      try {
        const highlighted = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
        return `<pre><code class="hljs language-${escapeHtml(lang)}">${highlighted}</code></pre>`
      } catch {
        // 高亮失败时回退到默认转义输出
      }
    }
    return ''
  },
})

/** 从正文首个非空行提取默认标题：去除 Markdown 标记，最多保留 max 个字符。 */
export function deriveTitle(content: string, max = 20): string {
  const firstLine = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith('```'))
  if (!firstLine) return ''
  const text = firstLine
    .replace(/^#{1,6}\s*/, '')
    .replace(/^[>*-]\s*/, '')
    .replace(/^\d+[.)]\s*/, '')
    .replace(/[*_`~]/g, '')
    .trim()
  return text.slice(0, max)
}

/** 渲染为标准 HTML 展示形式（不带公众号内联样式）。 */
export function renderPlainHtml(source: string): string {
  return DOMPurify.sanitize(renderer.render(source), { USE_PROFILES: { html: true } })
}
