/** 結構化欄位共用的寫法：值一律寫進 metadata，清空時整個欄位拿掉，儲存時才由 schema 驗證。 */
import type { ReactNode } from 'react'
import { tr } from '@/core/i18n'
import type { KnowledgeType } from '@/core/schema'
import { Field } from './fields'

export type Meta = Record<string, unknown>
export interface FamilyFieldsProps { book: { id?: string; type: KnowledgeType; title: string; metadata: Meta }; patch(m: Meta): void }
export const unset = tr('未指定', 'Not set')

const blank = (v: unknown) => v === undefined || v === '' || (Array.isArray(v) && !v.length)
/** 寫入幾個欄位；空字串、空陣列與 undefined 代表移除，其他欄位不動 */
export const withMeta = (meta: Meta, values: Meta): Meta => Object.fromEntries(Object.entries({ ...meta, ...values }).filter(([k, v]) => !(k in values) || !blank(v)))

export interface MetaFields {
  set(values: Meta): void
  select<T extends string>(label: string, key: string, options: readonly T[], names: Record<T, string>): ReactNode
  text(label: string, key: string, placeholder?: string, opts?: { long?: boolean; max?: number }): ReactNode
}
export function metaFields(meta: Meta, patch: (m: Meta) => void): MetaFields {
  const set = (values: Meta) => patch(withMeta(meta, values))
  const value = (key: string) => (meta[key] as string | undefined) ?? ''
  return {
    set,
    select: (label, key, options, names) => (
      <Field label={label}><select className="input" value={value(key)} onChange={(e) => set({ [key]: e.target.value })}><option value="">{unset}</option>{options.map((o) => <option key={o} value={o}>{names[o]}</option>)}</select></Field>
    ),
    text(label, key, placeholder = '', { long = false, max = 200 } = {}) {
      const props = { className: `input ${long ? 'min-h-16' : ''}`, placeholder, maxLength: max, value: value(key), onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value }) }
      return <Field label={label}>{long ? <textarea {...props} /> : <input {...props} />}</Field>
    },
  }
}
