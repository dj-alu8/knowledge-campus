/** 由 Zod 定義產生 content/schema 下的 JSON Schema 與範本，避免手動維護兩份規格。 */
import { writeFileSync } from 'node:fs'
import { buildSchemaFiles } from '../build/schema-files.ts'

for (const [path, text] of Object.entries(buildSchemaFiles())) {
  writeFileSync(path, text)
  console.log('wrote', path)
}
