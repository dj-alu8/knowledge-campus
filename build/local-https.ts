/**
 * 在區域網路使用 HTTPS，手機登入時密碼才不會以明文傳送。只在 --mode https 啟用（npm run dev:https、preview:https）。
 * 預設由 vite-plugin-mkcert 建立憑證：第一次會下載 mkcert，並在這台電腦安裝一個本機憑證授權單位（CA）。
 * 已經有憑證時，用 CAMPUS_HTTPS_CERT 與 CAMPUS_HTTPS_KEY 指定檔案，就不會下載或安裝任何東西。
 */
import { readFileSync } from 'node:fs'
import type { PluginOption, UserConfig } from 'vite'

export const HTTPS_MODE = 'https'

export async function localHttps(mode: string, env: Record<string, string | undefined> = process.env): Promise<{ plugins: PluginOption[]; serve: Pick<UserConfig, 'server' | 'preview'> }> {
  if (mode !== HTTPS_MODE) return { plugins: [], serve: {} }
  const { CAMPUS_HTTPS_CERT: cert, CAMPUS_HTTPS_KEY: key } = env
  if (!cert !== !key) throw new Error('CAMPUS_HTTPS_CERT 與 CAMPUS_HTTPS_KEY 必須一起設定')
  if (cert && key) {
    const https = { cert: readFileSync(cert), key: readFileSync(key) }
    return { plugins: [], serve: { server: { https }, preview: { https } } }
  }
  const { default: mkcert } = await import('vite-plugin-mkcert')
  return { plugins: [mkcert()], serve: {} }
}
