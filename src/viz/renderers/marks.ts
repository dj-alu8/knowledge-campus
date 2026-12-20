import { tr } from '@/core/i18n'
import type { Mark } from '../types'

/** 每種狀態除了顏色，線條粗細與虛線也不同，不只靠顏色辨識 */
export const MARKS: Record<Mark | 'none', { fill: string; stroke: string; text: string; label: string; dash?: string; width: number }> = {
  none: { fill: 'var(--surface)', stroke: 'var(--ink-3)', text: 'var(--ink)', label: tr('未處理', 'Not processed'), width: 1.5 },
  active: { fill: 'var(--brass-soft)', stroke: 'var(--brass)', text: 'var(--ink)', label: tr('正在檢查', 'Being checked'), width: 3.5 },
  changed: { fill: 'var(--coral-soft)', stroke: 'var(--coral)', text: 'var(--ink)', label: tr('剛剛改變', 'Just changed'), width: 3.5 },
  pivot: { fill: 'var(--sky)', stroke: 'var(--sky-ink)', text: 'var(--ink)', label: tr('目前基準', 'Current pivot'), width: 3 },
  done: { fill: 'var(--moss-soft)', stroke: 'var(--moss)', text: 'var(--ink)', label: tr('已確定', 'Settled'), width: 2.5 },
  excluded: { fill: 'transparent', stroke: 'var(--line)', text: 'var(--ink-3)', label: tr('不在範圍', 'Out of range'), dash: '4 4', width: 1.5 },
}
