import { openDB, type IDBPDatabase } from 'idb'

export interface Article {
  id: string
  title: string
  content: string
  createdAt: number
  updatedAt: number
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

export function createArticle(content = ''): Article {
  const now = Date.now()
  return {
    id: crypto.randomUUID(),
    title: '',
    content,
    createdAt: now,
    updatedAt: now,
  }
}

export async function loadArticles(): Promise<Article[]> {
  const db = await getDb()
  const articles = (await db.getAll(STORE_NAME)) as Article[]
  return articles.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function saveArticle(article: Article): Promise<void> {
  const db = await getDb()
  await db.put(STORE_NAME, article)
}

export async function removeArticle(id: string): Promise<void> {
  const db = await getDb()
  await db.delete(STORE_NAME, id)
}
