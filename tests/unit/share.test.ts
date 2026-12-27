/** 路由模式、分享預覽與建置設定。 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { localHttps } from '../../build/local-https'
import { readSite } from '../../build/site'
import { bookPage } from '../../build/vite-plugin-share'
import { currentRoute, fromHashUrl, hrefOf } from '@/app/route'

const book = { title: '測試 "A" & <B>$&', slug: 'test-book', summary: '**重點**：`x < y`，結束。', metadata: { photo: { src: 'landmarks/photos/a.webp', width: 960, height: 600 } } }
const index = readFileSync('index.html', 'utf8').replace('</head>', '  <meta property="og:title" content="首頁">\n    <meta name="twitter:card" content="summary">\n  </head>')
const count = (html: string, s: string) => html.split(s).length - 1

describe('建置設定', () => {
  it('預設為 Hash 路由與相對路徑；history 使用絕對路徑', () => {
    expect(readSite({})).toEqual({ history: false, url: null, base: './' })
    expect(readSite({ CAMPUS_ROUTER: 'history', CAMPUS_SITE_URL: 'https://a.test' })).toEqual({ history: true, url: 'https://a.test/', base: '/' })
    expect(readSite({ CAMPUS_SITE_URL: 'https://a.test/campus' }).url).toBe('https://a.test/campus/')
  })
  it('設定錯誤時停止建置，不默默忽略', () => {
    for (const env of [{ CAMPUS_ROUTER: 'browser' }, { CAMPUS_SITE_URL: 'a.test' }, { CAMPUS_SITE_URL: 'javascript:alert(1)' }, { CAMPUS_ROUTER: 'history', CAMPUS_SITE_URL: 'https://a.test/sub/' }]) expect(() => readSite(env), JSON.stringify(env)).toThrow()
  })
  it('一般模式不啟用 HTTPS；憑證與金鑰必須一起設定', async () => {
    expect(await localHttps('development', { CAMPUS_HTTPS_CERT: 'x', CAMPUS_HTTPS_KEY: 'y' })).toEqual({ plugins: [], serve: {} })
    await expect(localHttps('https', { CAMPUS_HTTPS_CERT: 'x' })).rejects.toThrow('一起設定')
  })
})

describe('分享預覽', () => {
  const url = 'https://a.test/campus/'
  it('標題、說明、圖片與網址都是這本書的，文字經過跳脫', () => {
    for (const history of [true, false]) {
      const html = bookPage(book, index, { history, url, base: history ? '/' : './' })
      expect(html).toContain('<title>測試 &#34;A&#34; &#38; &#60;B&#62;$&#38; — ')
      expect(html).toContain('<meta property="og:title" content="測試 &#34;A&#34; &#38; &#60;B&#62;$&#38;" />')
      expect(html).toContain('content="重點：x &#60; y，結束。"')
      expect(html).toContain(`<meta property="og:url" content="${url}book/test-book" />`)
      expect(html).toContain(`<meta property="og:image" content="${url}landmarks/photos/a.webp" />`)
      expect(html).not.toContain('首頁')
      expect(html).not.toContain('**')
      for (const tag of ['og:title', '<title>', 'name="description"', 'twitter:card']) expect(count(html, tag), tag).toBe(1)
    }
  })
  it('history 模式是完整的網站；hash 模式轉到原本的網址', () => {
    expect(bookPage(book, index, { history: true, url, base: '/' })).toContain('<div id="root">')
    const hash = bookPage(book, index, { history: false, url, base: './' })
    expect(hash).toContain("location.replace('../#/book/test-book' + location.search)")
    expect(hash).not.toContain('<div id="root">')
  })
  it('沒有網站網址時省略圖片與網址；沒有照片的書使用預設圖片', () => {
    const none = bookPage(book, index, { history: false, url: null, base: './' })
    expect(none).toContain('og:title')
    expect(none).not.toMatch(/og:image|og:url|canonical/)
    expect(bookPage({ ...book, metadata: {} }, index, { history: false, url, base: './' })).toContain(`${url}icons/share.png`)
  })
})

describe('路由', () => {
  const at = (href: string) => { const u = new URL(href, 'https://a.test'); return { pathname: u.pathname, search: u.search, hash: u.hash } }
  it('兩種模式取得相同的頁面與查詢參數', () => {
    expect(currentRoute(at('/campus/#/atlas?c=JPN'), false)).toBe('/atlas?c=JPN')
    expect(currentRoute(at('/atlas?c=JPN'), true)).toBe('/atlas?c=JPN')
    expect(currentRoute(at('/campus/'), false)).toBe('/')
    expect([hrefOf('/quiz', false), hrefOf('/quiz', true)]).toEqual(['#/quiz', '/quiz'])
  })
  it('舊網址轉成新網址，但不會被帶到其他網站', () => {
    expect(fromHashUrl(at('/#/book/x?chapter=a'))).toBe('/book/x?chapter=a')
    for (const h of ['/', '/#main', '/#//evil.test', '/#/\\evil.test']) expect(fromHashUrl(at(h)), h).toBeNull()
  })
})
