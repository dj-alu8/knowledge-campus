/** 依知識家族顯示結構化欄位；新增書籍與編輯頁共用。沒有結構化欄位的家族不顯示。 */
import type { ComponentType } from 'react'
import { structuredFamily, type StructuredFamily } from '@/core/families'
import { HistoryFields } from './HistoryFields'
import { LandmarkFields } from './LandmarkFields'
import type { FamilyFieldsProps } from './metadata'
import { TrafficFields } from './TrafficFields'

const FORMS: Record<StructuredFamily, ComponentType<FamilyFieldsProps>> = { history: HistoryFields, traffic: TrafficFields, landmark: LandmarkFields }

export function FamilyFields(props: FamilyFieldsProps) {
  const family = structuredFamily(props.book.type)
  if (!family) return null
  const Form = FORMS[family]
  return <Form {...props} />
}
