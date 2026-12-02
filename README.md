# mdloom

Markdown 在线轻量写作编辑器，支持微信公众号排版。

写作、实时预览、公众号排版与一键复制 HTML 均在浏览器内完成，无需登录；后续可通过可选的本地服务一键发布到公众号草稿箱。

## 架构

```mermaid
flowchart LR
    subgraph browser["浏览器（apps/web · Vue 3 + TS + Vite）"]
        editor["编辑器<br/>Markdown 源码"] --> render["渲染管线<br/>markdown-it + 代码高亮"]
        render --> theme["公众号排版<br/>主题样式内联"]
        theme --> preview["实时预览"]
        theme --> copy["一键复制<br/>富文本到剪贴板"]
        editor -- 500ms 防抖 --> db[("IndexedDB<br/>文章自动保存")]
        db --> list["文章列表<br/>导入 / 导出 .md"]
    end

    copy -- 手动粘贴 --> mp["微信公众号后台"]
    future["apps/server（规划中）<br/>Fastify 轻量后端<br/>AppSecret · token 缓存 · 图片上传"] -- 草稿箱 API --> wx["微信开放平台"]
    copy -- 发布草稿箱（可选） --> future
```

- 纯前端部分（当前实现）：编辑、预览、排版、复制、本地存储
- 后端部分（`apps/server`，暂不实现，仅规划）：发布草稿箱必须经过服务端——AppSecret 不能进浏览器、微信要求固定公网 IP 白名单、图片需上传到微信图床

## 目录结构

```
mdloom/
├─ apps/
│  └─ web/          # Vue 3 + TypeScript + Vite 前端
├─ packages/        # 预留共享包（暂未创建）
├─ pnpm-workspace.yaml
└─ package.json     # 根包：共享工具与命令编排
```

后续新增后端时放入 `apps/server`，共享代码放入 `packages/*`，无需再改 workspace 配置。

## 环境要求

- Node.js `^22.18.0 || >=24.12.0`
- pnpm

## 常用命令

```sh
pnpm install      # 安装全部依赖（同时安装 git hooks）
pnpm dev:web      # 启动前端开发服务器
pnpm dev          # 启动 apps/ 下所有应用
pnpm type-check   # 类型检查
pnpm lint         # oxlint + eslint
pnpm format       # Prettier 格式化
```

应用内命令可用 `pnpm --filter @mdloom/web <script>` 执行，例如 `pnpm --filter @mdloom/web build`。

## 部署

### 前端（apps/web）

构建产物为纯静态文件：

```sh
pnpm build   # 输出到 apps/web/dist
```

#### 方式 1：静态托管

适用于 Vercel / Netlify / 自有 Nginx 等：

- 构建命令：`pnpm build`
- 输出目录：`apps/web/dist`
- 自有服务器 Nginx 需配置 history 路由回退：`try_files $uri $uri/ /index.html`

#### 方式 2：Cloudflare Pages

连接 Git 仓库后，构建配置填写：

- 框架预设：Vue
- 构建命令：`pnpm build`
- 构建输出目录：`apps/web/dist`
- 根路径：`/`（留空）
- 环境变量：`NODE_VERSION=22.18.0`

### 后端（apps/server，暂未实现）

规划中的注意事项，实现时需满足：

- 微信开放平台要求调用方使用**固定公网 IPv4**，需部署在有固定出口 IP 的服务器（云服务器或微信云托管），并把该 IP 加入公众号后台的 IP 白名单
- AppID / AppSecret 通过服务端环境变量注入，不进代码仓库
- 前端部署后需将 API 基地址指向后端域名并启用 HTTPS

## 前后端分工

- 写作、实时预览、公众号排版与复制 HTML 全部在前端完成
- 发布到公众号草稿箱需要后端转发（AppSecret 保管、固定公网 IP 白名单、图片素材上传），后续在 `apps/server` 实现（暂不实现，仅预留位置）

## License

本项目基于 [MIT License](./LICENSE) 开源，主要依赖：

- [Vue 3](https://github.com/vuejs/core) · [Vant](https://github.com/youzan/vant) · [md-editor-v3](https://github.com/imzbf/md-editor-v3) · [markdown-it](https://github.com/markdown-it/markdown-it) · [highlight.js](https://github.com/highlightjs/highlight.js)
