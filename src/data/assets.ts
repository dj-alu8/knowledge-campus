import { assets } from 'virtual:kc/assets'

/** 書籍資料只保存 ./assets/… 相對路徑，顯示時才換成實際網址，因此匯出與覆寫都不會留下失效連結 */
export function resolveAsset(path: string | undefined, bookId?: string): string | undefined {
  if (!path?.startsWith('./assets/')) return path
  return (assets.find((a) => a.path === path && a.bookId === bookId) ?? assets.find((a) => a.path === path))?.url
}
