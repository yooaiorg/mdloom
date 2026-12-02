/**
 * 公众号排版主题：参考 md-wechat 的主题结构。
 * 基础样式兜底 + 主题按需覆盖 + 安全线后处理，最终全部内联到 HTML。
 * 禁区：position 定位、<style>、动画、百分比偏移。
 */

export type WechatThemeName = 'default' | 'reading' | 'minimal'

export interface WechatThemeOption {
  value: WechatThemeName
  label: string
}

export interface WechatStyles {
  container: string
  h1: string
  h2: string
  h3: string
  h4: string
  h5: string
  h6: string
  p: string
  liP: string
  blockquote: string
  blockquoteNested: string
  bqP: string
  ul: string
  ol: string
  li: string
  a: string
  strong: string
  em: string
  s: string
  mark: string
  img: string
  caption: string
  hr: string
  hrHtml: string
  code: string
  tableWrap: string
  table: string
  th: string
  td: string
  tr: string
  pre: string
  preBody: string
  preCode: string
  tokenColors: Record<string, string>
}

export interface WechatTheme {
  id: WechatThemeName
  name: string
  primary: string
  font: 'sans' | 'serif' | 'rounded'
  surface: string
  styles: (p: string, font: string) => Partial<WechatStyles>
}

const FONT_STACKS = {
  sans: `-apple-system-font,BlinkMacSystemFont,'Helvetica Neue','PingFang SC','Hiragino Sans GB','Microsoft YaHei',Arial,sans-serif`,
  serif: `Georgia,'Times New Roman','Songti SC','STSong','SimSun',serif`,
  rounded: `'Yuanti SC','YouYuan','PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif`,
  mono: `Menlo,Consolas,'Courier New',monospace`,
} as const

const GILDED_TOKENS: Record<string, string> = {
  'hljs-keyword': '#9a5b3f',
  'hljs-selector-tag': '#9a5b3f',
  'hljs-literal': '#9a5b3f',
  'hljs-section': '#9a5b3f',
  'hljs-string': '#5f7a5a',
  'hljs-regexp': '#5f7a5a',
  'hljs-number': '#9a7b4f',
  'hljs-attr': '#9a7b4f',
  'hljs-attribute': '#9a7b4f',
  'hljs-variable': '#8a6f45',
  'hljs-title': '#7a5c8a',
  'hljs-built_in': '#a06a3a',
  'hljs-symbol': '#a06a3a',
  'hljs-comment': '#9a9183',
  'hljs-name': '#5f7a5a',
}

const GITHUB_LIGHT_TOKENS: Record<string, string> = {
  'hljs-keyword': '#d73a49',
  'hljs-selector-tag': '#d73a49',
  'hljs-literal': '#d73a49',
  'hljs-section': '#d73a49',
  'hljs-string': '#032f62',
  'hljs-regexp': '#032f62',
  'hljs-number': '#005cc5',
  'hljs-attr': '#005cc5',
  'hljs-attribute': '#005cc5',
  'hljs-variable': '#005cc5',
  'hljs-title': '#6f42c1',
  'hljs-built_in': '#e36209',
  'hljs-symbol': '#e36209',
  'hljs-comment': '#6a737d',
  'hljs-name': '#22863a',
}

/** 所有主题的兜底样式：主题未覆盖的元素都落在这里。尺寸用 em，跟随正文字号缩放。 */
function baseStyles(p: string, font: string): WechatStyles {
  return {
    container: `font-family:${font};font-size:16px;line-height:1.8;color:#3f3f46;letter-spacing:0.02em;padding:0 8px;background-color:#ffffff;`,
    h1: `font-size:1.4em;font-weight:700;text-align:center;color:${p};margin:1.5em 8px 0.9em;line-height:1.4;letter-spacing:0.02em;`,
    h2: `font-size:1.2em;font-weight:700;color:#18181b;margin:1.8em 8px 0.9em;padding-left:0.55em;border-left:5px solid ${p};line-height:1.45;`,
    h3: `font-size:1.1em;font-weight:700;color:#18181b;margin:1.6em 8px 0.7em;padding-left:0.5em;border-left:3px solid ${p};line-height:1.45;`,
    h4: `font-size:1em;font-weight:700;color:${p};margin:1.4em 8px 0.6em;line-height:1.45;`,
    h5: `font-size:0.94em;font-weight:700;color:#3f3f46;margin:1.3em 8px 0.55em;line-height:1.5;`,
    h6: `font-size:0.86em;font-weight:700;color:#71717a;margin:1.2em 8px 0.5em;line-height:1.5;letter-spacing:0.05em;`,
    p: 'margin:0 8px 1.3em;',
    liP: 'margin:0 0 0.4em;text-align:left;text-indent:0;',
    blockquote: `margin:1.5em 8px;padding:0.8em 1em;background-color:#f4f4f5;border-left:4px solid ${p};border-radius:0 8px 8px 0;color:#52525b;font-size:0.94em;`,
    blockquoteNested: '',
    bqP: 'margin:0;text-indent:0;',
    ul: 'margin:0.8em 8px 1.3em;padding-left:1.5em;text-align:left;text-indent:0;list-style-type:disc;list-style-position:outside;',
    ol: 'margin:0.8em 8px 1.3em;padding-left:1.5em;text-align:left;text-indent:0;list-style-type:decimal;list-style-position:outside;',
    li: 'margin:0.4em 0;text-align:left;text-indent:0;',
    a: `color:${p};text-decoration:none;border-bottom:1px solid ${p};padding-bottom:1px;`,
    strong: `font-weight:700;color:${p};`,
    em: 'font-style:italic;color:#52525b;',
    s: 'color:#a1a1aa;text-decoration-thickness:1px;',
    mark: `background-color:${p}26;padding:0 2px;border-radius:3px;`,
    img: 'display:block;max-width:100%;margin:1.2em auto;border-radius:8px;',
    caption:
      'display:block;text-align:center;font-size:0.78em;color:#a1a1aa;margin:-0.5em 0 1.2em;letter-spacing:0.04em;',
    hr: 'border:none;border-top:1px solid #e4e4e7;margin:2em 16px;',
    hrHtml: '',
    code: `font-family:${FONT_STACKS.mono};font-size:0.86em;background-color:#f2f3f5;color:#c0341d;padding:2px 6px;border-radius:5px;`,
    tableWrap: 'overflow-x:auto;margin:1.2em 8px;',
    table: 'width:100%;border-collapse:collapse;font-size:0.9em;',
    th: `border:1px solid #e4e4e7;padding:8px 12px;background-color:${p}14;font-weight:700;text-align:left;`,
    td: 'border:1px solid #e4e4e7;padding:8px 12px;',
    tr: 'border-bottom:1px solid #e4e4e7;',
    pre: 'margin:1.45em 8px;overflow:hidden;background-color:#f4f4f5;border-radius:8px;',
    preBody: 'margin:0;padding:12px 14px;overflow-x:auto;background-color:#f4f4f5;',
    preCode: `display:block;font-family:${FONT_STACKS.mono};font-size:0.86em;color:#3f3f46;background-color:transparent;border:0;padding:0;white-space:pre;word-break:normal;overflow-wrap:normal;`,
    tokenColors: GITHUB_LIGHT_TOKENS,
  }
}

export const WECHAT_THEMES: readonly WechatTheme[] = [
  {
    id: 'default',
    name: '默认',
    primary: '#576b95',
    font: 'sans',
    surface: '#ffffff',
    styles: () => ({
      container:
        'padding:0 8px;font-family:-apple-system-font,BlinkMacSystemFont,"Helvetica Neue","PingFang SC","Hiragino Sans GB","Microsoft YaHei",Arial,sans-serif;font-size:16px;line-height:1.75;color:#3f3f3f;letter-spacing:0.5px;background-color:#ffffff;word-wrap:break-word;',
      h1: 'font-size:22px;font-weight:600;color:#333333;line-height:1.4;margin:1.5em 0 0.8em;',
      h2: 'font-size:20px;font-weight:600;color:#333333;line-height:1.4;margin:1.5em 0 0.8em;',
      h3: 'font-size:18px;font-weight:600;color:#333333;line-height:1.4;margin:1.4em 0 0.7em;',
      h4: 'font-size:17px;font-weight:600;color:#333333;line-height:1.4;margin:1.3em 0 0.6em;',
      h5: 'font-size:16px;font-weight:600;color:#333333;line-height:1.4;margin:1.2em 0 0.5em;',
      h6: 'font-size:15px;font-weight:600;color:#333333;line-height:1.4;margin:1.2em 0 0.5em;',
      p: 'margin:1em 0;line-height:1.75;color:#3f3f3f;letter-spacing:0.5px;',
      strong: 'font-weight:600;color:#333333;',
      em: 'font-style:italic;color:#3f3f3f;',
      a: 'color:#576b95;text-decoration:none;',
      ul: 'margin:1em 0;padding-left:1.5em;list-style-type:disc;',
      ol: 'margin:1em 0;padding-left:1.5em;list-style-type:decimal;',
      li: 'margin:0.5em 0;line-height:1.75;',
      blockquote:
        'margin:1em 0;padding:8px 12px;background-color:#f7f7f7;border-left:4px solid #e0e0e0;color:#666666;font-size:15px;line-height:1.75;',
      code: 'font-family:Consolas,Monaco,"Courier New",monospace;font-size:14px;padding:2px 4px;background-color:transparent;color:#d14;border:1px solid #e0e0e0;border-radius:3px;',
      pre: 'margin:1em 0;overflow:hidden;background-color:#f6f8fa;border:1px solid #e0e0e0;border-radius:4px;',
      preBody:
        'margin:0;padding:12px 16px;overflow-x:auto;background-color:#f6f8fa;line-height:1.6;',
      preCode:
        'display:block;font-family:Consolas,Monaco,"Courier New",monospace;font-size:14px;color:#24292e;background-color:transparent;border:0;padding:0;white-space:pre;word-break:normal;overflow-wrap:normal;',
      hr: 'margin:2em 0;border:none;border-top:1px solid #e0e0e0;',
      img: 'display:block;max-width:100%;height:auto;margin:1.5em auto;border-radius:4px;',
      tableWrap: 'overflow-x:auto;margin:1em 0;',
      table: 'width:100%;border-collapse:collapse;font-size:14px;',
      th: 'padding:8px 10px;border:1px solid #e0e0e0;background-color:#f7f7f7;font-weight:600;text-align:left;',
      td: 'padding:8px 10px;border:1px solid #e0e0e0;',
      tr: 'border-bottom:1px solid #e0e0e0;',
      s: 'color:#999999;text-decoration:line-through;',
      mark: 'background-color:#fff3cd;padding:0 2px;border-radius:3px;',
      caption: 'display:block;text-align:center;font-size:13px;color:#999999;margin:0.5em 0 1em;',
      tokenColors: GITHUB_LIGHT_TOKENS,
    }),
  },
  {
    id: 'reading',
    name: '悦读',
    primary: '#b0703f',
    font: 'serif',
    surface: '#fffdf8',
    styles: (p, font) => ({
      container: `font-family:${font};font-size:16px;line-height:1.9;color:#4a4038;letter-spacing:0.02em;padding:12px 8px 24px;background-color:#fffdf8;`,
      h1: 'font-size:1.55em;font-weight:600;text-align:center;color:#332b23;margin:1.5em 8px 1em;letter-spacing:0.08em;line-height:1.5;padding-bottom:0.5em;border-bottom:1px solid #e8dccb;',
      h2: `font-size:1.22em;font-weight:600;color:#332b23;margin:1.8em 8px 0.8em;padding-left:0.6em;border-left:4px solid ${p};line-height:1.5;`,
      h3: 'font-size:1.06em;font-weight:600;color:#5a4632;margin:1.6em 8px 0.7em;line-height:1.6;',
      h4: `font-size:1em;font-weight:600;color:${p};margin:1.5em 8px 0.6em;line-height:1.6;`,
      h5: 'font-size:0.94em;font-weight:600;color:#6d6458;margin:1.4em 8px 0.55em;line-height:1.6;',
      h6: 'font-size:0.86em;font-weight:600;color:#9a8e7c;margin:1.3em 8px 0.5em;line-height:1.6;',
      p: 'margin:0 8px 1.15em;line-height:1.9;color:#4a4038;',
      liP: 'margin:0 0 0.35em;line-height:1.85;',
      blockquote:
        'margin:1.5em 8px;padding:10px 14px;background-color:#fbf4e7;border-left:4px solid #d8b98a;border-radius:0 6px 6px 0;color:#6e5a44;font-size:0.96em;line-height:1.85;',
      bqP: 'margin:0;',
      ul: 'margin:1em 8px 1.3em;padding-left:1.6em;list-style-type:disc;',
      ol: 'margin:1em 8px 1.3em;padding-left:1.6em;list-style-type:decimal;',
      li: 'margin:0.45em 0;line-height:1.85;',
      a: `color:${p};text-decoration:none;border-bottom:1px dashed #c9a37a;`,
      strong: 'font-weight:600;color:#7a4a26;',
      em: 'font-style:italic;color:#5f574d;',
      s: 'color:#a89c87;text-decoration-color:#d8b98a;',
      mark: 'background-color:#f7ead4;color:#6e4a2a;padding:0 2px;border-radius:3px;',
      img: 'display:block;max-width:100%;margin:1.4em auto;padding:4px;border:1px solid #e8dccb;border-radius:4px;',
      hrHtml:
        '<p style="text-align:center;color:#b8ab8e;margin:2em 0;letter-spacing:0.5em;">· · ·</p>',
      code: `font-family:${FONT_STACKS.mono};font-size:0.86em;background-color:transparent;color:#a05a2c;padding:2px 4px;border:1px solid #e8dccb;border-radius:3px;`,
      tableWrap: 'overflow-x:auto;margin:1.2em 8px;',
      table: 'width:100%;border-collapse:collapse;font-size:0.9em;',
      th: 'border:1px solid #e8dccb;padding:8px 12px;background-color:#faf5ea;font-weight:600;text-align:left;',
      td: 'border:1px solid #e8dccb;padding:8px 12px;',
      tr: 'border-bottom:1px solid #e8dccb;',
      pre: 'margin:1.4em 8px;overflow:hidden;background-color:#f6efe4;border:1px solid #e8dccb;border-radius:6px;',
      preBody: 'margin:0;padding:12px 14px;overflow-x:auto;background-color:#f6efe4;',
      preCode: `display:block;font-family:${FONT_STACKS.mono};font-size:0.84em;color:#4a4038;background-color:transparent;border:0;padding:0;white-space:pre;word-break:normal;overflow-wrap:normal;`,
      tokenColors: {
        'hljs-keyword': '#a43d3d',
        'hljs-selector-tag': '#a43d3d',
        'hljs-literal': '#a43d3d',
        'hljs-section': '#a43d3d',
        'hljs-string': '#3f6f52',
        'hljs-regexp': '#3f6f52',
        'hljs-number': '#9a6700',
        'hljs-attr': '#9a6700',
        'hljs-attribute': '#9a6700',
        'hljs-variable': '#9a6700',
        'hljs-title': '#8a4f9e',
        'hljs-built_in': '#b0703f',
        'hljs-symbol': '#b0703f',
        'hljs-comment': '#9a8b7a',
        'hljs-name': '#3f6f52',
      },
    }),
  },
  {
    id: 'minimal',
    name: '鎏金',
    primary: '#9a7b4f',
    font: 'sans',
    surface: '#faf8f3',
    styles: (_p, font) => ({
      container: `font-family:${font};font-size:16px;line-height:1.85;color:#2f2b26;letter-spacing:0.01em;padding:20px 16px 30px;background-color:#faf8f3;`,
      h1: `font-family:Georgia,'Times New Roman','Songti SC',serif;font-size:1.65em;font-weight:600;text-align:center;color:#1f1d1a;margin:0.9em 0 1.1em;padding-bottom:0.55em;border-bottom:1px solid #d8cdb8;line-height:1.5;letter-spacing:0.14em;`,
      h2: `font-family:Georgia,'Times New Roman','Songti SC',serif;font-size:1.28em;font-weight:600;color:#1f1d1a;margin:2em 0 0.9em;padding-bottom:0.35em;border-bottom:1px solid #e3d9c5;line-height:1.5;letter-spacing:0.04em;`,
      h3: 'font-size:1.06em;font-weight:600;color:#5a4a35;margin:1.7em 0 0.7em;padding-left:0.5em;border-left:2px solid #c9b28a;line-height:1.6;',
      h4: 'font-size:1em;font-weight:600;color:#9a7b4f;margin:1.5em 0 0.6em;line-height:1.6;letter-spacing:0.04em;',
      h5: 'font-size:0.94em;font-weight:600;color:#6b6255;margin:1.4em 0 0.55em;line-height:1.6;',
      h6: 'font-size:0.86em;font-weight:600;color:#8d8577;margin:1.3em 0 0.5em;line-height:1.6;letter-spacing:0.08em;',
      p: 'margin:0 0 1.15em;line-height:1.85;color:#3a352e;',
      liP: 'margin:0 0 0.4em;line-height:1.8;',
      blockquote:
        'margin:1.6em 0;padding:12px 18px;background-color:#f3efe6;border-left:3px solid #c9b28a;border-radius:0 6px 6px 0;color:#6b6255;font-size:0.96em;line-height:1.8;',
      bqP: 'margin:0;',
      ul: 'margin:1em 0 1.3em;padding-left:1.6em;list-style-type:disc;',
      ol: 'margin:1em 0 1.3em;padding-left:1.6em;list-style-type:decimal;',
      li: 'margin:0.45em 0;line-height:1.8;',
      a: 'color:#9a7b4f;text-decoration:none;border-bottom:1px solid #d8c7a8;',
      strong: 'font-weight:600;color:#1f1d1a;',
      em: 'font-style:italic;color:#6b6255;',
      s: 'color:#a39a8c;text-decoration-color:#c9b28a;',
      mark: 'background-color:#f0e6d3;color:#5a4a35;padding:0 2px;border-radius:3px;',
      img: 'display:block;max-width:100%;height:auto;margin:1.5em auto;border:1px solid #e3d9c5;border-radius:4px;',
      hrHtml:
        '<p style="text-align:center;color:#c9b28a;margin:2.3em 0;letter-spacing:0.5em;">✦ ✦ ✦</p>',
      code: `font-family:${FONT_STACKS.mono};font-size:0.86em;padding:2px 5px;background-color:transparent;color:#8a5a2b;border:1px solid #e3d9c5;border-radius:3px;`,
      tableWrap: 'overflow-x:auto;margin:1.5em 0;',
      table: 'width:100%;border-collapse:collapse;font-size:0.9em;',
      th: 'padding:8px 10px;border:1px solid #e3d9c5;background-color:#f3efe6;color:#1f1d1a;font-weight:600;text-align:left;',
      td: 'padding:8px 10px;border:1px solid #e3d9c5;color:#3a352e;',
      tr: 'border-bottom:1px solid #e3d9c5;',
      pre: 'margin:1.5em 0;overflow:hidden;background-color:#f3efe6;border:1px solid #e3d9c5;border-radius:6px;',
      preBody:
        'margin:0;padding:12px 16px;overflow-x:auto;background-color:#f3efe6;line-height:1.7;',
      preCode: `display:block;font-family:${FONT_STACKS.mono};font-size:0.85em;color:#3a352e;background-color:transparent;border:0;padding:0;white-space:pre;word-break:normal;overflow-wrap:normal;`,
      caption:
        'display:block;text-align:center;font-size:0.78em;color:#8d8577;margin:0.5em 0 1.2em;letter-spacing:0.04em;',
      tokenColors: GILDED_TOKENS,
    }),
  },
]

export const WECHAT_THEME_OPTIONS: readonly WechatThemeOption[] = WECHAT_THEMES.map(
  ({ id, name }) => ({ value: id, label: name }),
)

export function isWechatThemeName(value: unknown): value is WechatThemeName {
  return WECHAT_THEMES.some((theme) => theme.id === value)
}

export function getWechatTheme(name: WechatThemeName): WechatTheme {
  return WECHAT_THEMES.find((theme) => theme.id === name) ?? WECHAT_THEMES[0]!
}

/** 合成最终样式表：基础样式 + 主题覆盖 + 跨主题安全线。 */
export function buildStyles(theme: WechatTheme): WechatStyles {
  const font = FONT_STACKS[theme.font]
  const styles: WechatStyles = {
    ...baseStyles(theme.primary, font),
    ...theme.styles(theme.primary, font),
  }

  // 长 token 必须能断行；列表不应继承引用块或自定义容器的居中 / 首行缩进。
  styles.container += 'word-break:break-word;overflow-wrap:anywhere;'
  styles.ul += 'text-align:left;text-indent:0;list-style-position:outside;'
  styles.ol += 'text-align:left;text-indent:0;list-style-position:outside;'
  styles.li += 'text-align:left;text-indent:0;'
  styles.liP += 'text-align:left;text-indent:0;'

  // 公众号编辑器会给块级元素默认补 text-align:justify 与 text-indent:2em。
  // 含英文的段落、引用文字会被拉伸，代码块空格会被拉开导致缩进错乱，必须显式左对齐。
  styles.p += 'text-align:left;text-indent:0;'
  styles.blockquote += 'text-align:left;text-indent:0;'
  styles.bqP += 'text-align:left;text-indent:0;'
  styles.pre += 'text-align:left;text-indent:0;'
  styles.preBody += 'text-align:left;text-indent:0;'
  styles.preCode += 'text-align:left;text-indent:0;'

  // 嵌套引用降阶：剥掉外层引用的背景和边框，只留左边线，避免“泡中泡”。
  const borderColor =
    styles.blockquote.match(/border-left:\s*\d+px\s+\w+\s+([^;]+);/)?.[1]?.trim() || theme.primary
  styles.blockquoteNested = `margin:0.8em 0 0.4em;padding:0.15em 0 0.15em 0.9em;background-color:transparent;border:none;border-left:3px solid ${borderColor};border-radius:0;color:inherit;box-sizing:border-box;max-width:100%;text-align:left;text-indent:0;`

  return styles
}
