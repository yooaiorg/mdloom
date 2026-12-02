import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js/lib/common'
import DOMPurify from 'dompurify'
import {
  buildStyles,
  getWechatTheme,
  type WechatStyles,
  type WechatThemeName,
} from './wechat-themes'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const renderer = new MarkdownIt({
  html: false,
  breaks: true,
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

// 为块级元素标注源码行号，公众号预览点击后据此滚动到编辑器对应位置
renderer.core.ruler.push('source-line-mapping', (state) => {
  for (const token of state.tokens) {
    if (token.map?.length) {
      token.attrSet('data-md-line', String(token.map[0] + 1))
    }
  }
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

// 微信会剔除 <style>，复制到公众号必须把样式写进每个元素的内联 style。
// 规范参考：https://developers.weixin.qq.com/doc/subscription/guide/product/plugin_spec.html
const STYLE_KEY_ATTR = 'data-wx-style'
const THEME_HTML_ATTR = 'data-wx-theme-html'

function elementStyle(element: Element, styles: WechatStyles): string {
  const explicit = element.getAttribute(STYLE_KEY_ATTR)
  if (explicit) {
    const value = styles[explicit as keyof WechatStyles]
    if (typeof value === 'string') return value
  }

  const tag = element.tagName.toLowerCase()
  if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tag)) {
    return styles[tag as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6']
  }
  if (tag === 'p') {
    if (element.parentElement?.tagName.toLowerCase() === 'blockquote') return styles.bqP
    if (element.closest('li')) return styles.liP
    return styles.p
  }
  if (tag === 'blockquote') {
    return element.parentElement?.closest('blockquote')
      ? styles.blockquoteNested
      : styles.blockquote
  }

  switch (tag) {
    case 'ul':
      return styles.ul
    case 'ol':
      return styles.ol
    case 'li':
      return styles.li
    case 'a':
      return styles.a
    case 'strong':
    case 'b':
      return styles.strong
    case 'em':
    case 'i':
      return styles.em
    case 'del':
    case 's':
      return styles.s
    case 'mark':
      return styles.mark
    case 'img':
      return styles.img
    case 'figcaption':
      return styles.caption
    case 'hr':
      return styles.hr
    case 'table':
      return styles.table
    case 'th':
      return styles.th
    case 'td':
      return styles.td
    case 'tr':
      return styles.tr
    case 'code':
      return styles.code
  }

  for (const name of element.classList) {
    const color = styles.tokenColors[name]
    if (color) return `color:${color};`
  }
  return ''
}

function markThemeHtml(element: Element): void {
  element.setAttribute(THEME_HTML_ATTR, '')
}

function styledNode(document: Document, tag: string, key: keyof WechatStyles): HTMLElement {
  const element = document.createElement(tag)
  element.setAttribute(STYLE_KEY_ATTR, key)
  return element
}

function prepareStructure(document: Document, body: HTMLElement, styles: WechatStyles): void {
  // <pre> 在公众号窄屏下不会自动换行，改用 section 承载可滚动的代码窗口。
  body.querySelectorAll('pre').forEach((pre) => {
    const block = styledNode(document, 'section', 'pre')
    const line = pre.getAttribute('data-md-line')
    if (line) block.setAttribute('data-md-line', line)

    const content = styledNode(document, 'section', 'preBody')
    while (pre.firstChild) {
      const child = pre.firstChild
      if (child instanceof Element && child.tagName.toLowerCase() === 'code') {
        child.setAttribute(STYLE_KEY_ATTR, 'preCode')
      }
      content.appendChild(child)
    }
    block.appendChild(content)
    pre.replaceWith(block)
  })

  // 表格外层承担横向滚动，主题可以自定义边框和留白。
  body.querySelectorAll('table').forEach((table) => {
    const wrap = styledNode(document, 'section', 'tableWrap')
    table.replaceWith(wrap)
    wrap.appendChild(table)
  })

  if (styles.hrHtml) {
    body.querySelectorAll('hr').forEach((hr) => {
      const fragment = document.createRange().createContextualFragment(styles.hrHtml)
      fragment.querySelectorAll('*').forEach(markThemeHtml)
      hr.replaceWith(fragment)
    })
  }
}

interface WechatRenderOptions {
  /** 预览时保留源码行号映射，复制时移除。 */
  keepLineMapping?: boolean
}

/** 渲染为公众号排版 HTML：基础样式 + 主题覆盖 + 结构装饰，预览与复制使用同一套结果。 */
export function renderWechatHtml(
  source: string,
  themeName: WechatThemeName = 'default',
  options: WechatRenderOptions = {},
): string {
  const theme = getWechatTheme(themeName)
  const styles = buildStyles(theme)
  const document = new DOMParser().parseFromString(renderer.render(source), 'text/html')
  const body = document.body

  prepareStructure(document, body, styles)

  body.querySelectorAll('*').forEach((element) => {
    if (element.hasAttribute(THEME_HTML_ATTR)) return
    if (!options.keepLineMapping) element.removeAttribute('data-md-line')
    const style = elementStyle(element, styles)
    if (style) element.setAttribute('style', style)
  })

  body.querySelectorAll(`[${STYLE_KEY_ATTR}], [${THEME_HTML_ATTR}]`).forEach((element) => {
    element.removeAttribute(STYLE_KEY_ATTR)
    element.removeAttribute(THEME_HTML_ATTR)
  })

  const wrapper = document.createElement('section')
  wrapper.setAttribute('style', styles.container)
  while (body.firstChild) wrapper.appendChild(body.firstChild)

  return DOMPurify.sanitize(wrapper.outerHTML, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['style'],
  })
}

/** 把公众号样式 HTML 同时写入剪贴板的 text/html 与 text/plain，兼容不支持 ClipboardItem 的浏览器。 */
export async function copyWechatHtml(
  source: string,
  theme: WechatThemeName = 'default',
): Promise<void> {
  const html = renderWechatHtml(source, theme)
  const text = new DOMParser().parseFromString(html, 'text/html').body.textContent ?? ''

  if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([text], { type: 'text/plain' }),
        }),
      ])
      return
    } catch {
      // 权限受限时退回 execCommand
    }
  }

  const holder = document.createElement('div')
  holder.contentEditable = 'true'
  holder.style.position = 'fixed'
  holder.style.left = '-9999px'
  holder.style.top = '0'
  holder.innerHTML = html
  document.body.appendChild(holder)

  const selection = window.getSelection()
  const range = document.createRange()
  range.selectNodeContents(holder)
  selection?.removeAllRanges()
  selection?.addRange(range)
  const copied = document.execCommand('copy')
  holder.remove()
  selection?.removeAllRanges()

  if (!copied) throw new Error('浏览器拒绝了剪贴板写入')
}
