import { openDB, type IDBPDatabase } from 'idb'

export interface Article {
  id: string
  title: string
  content: string
  createdAt: number
  updatedAt: number
  sortAt?: number
}

const DB_NAME = 'mdloom'
const DB_VERSION = 1
const STORE_NAME = 'articles'

let dbPromise: Promise<IDBPDatabase> | undefined

function getDb(): Promise<IDBPDatabase> {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('updatedAt', 'updatedAt')
      }
    },
  })
  return dbPromise
}

// crypto.randomUUID 仅在安全上下文（HTTPS 或 localhost）可用，HTTP 局域网访问需要降级
function genId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function createArticle(content = ''): Article {
  const now = Date.now()
  return {
    id: genId(),
    title: '',
    content,
    createdAt: now,
    updatedAt: now,
    sortAt: now,
  }
}

export async function loadArticles(): Promise<Article[]> {
  const db = await getDb()
  const articles = (await db.getAll(STORE_NAME)) as Article[]
  return articles.sort((a, b) => (b.sortAt ?? b.updatedAt) - (a.sortAt ?? a.updatedAt))
}

export async function saveArticle(article: Article): Promise<void> {
  const db = await getDb()
  await db.put(STORE_NAME, article)
}

export async function removeArticle(id: string): Promise<void> {
  const db = await getDb()
  await db.delete(STORE_NAME, id)
}
