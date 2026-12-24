import type { Collection } from '@/core/schema'

export interface DomainGroup<C> { domain: string; collections: C[] }

/**
 * 依「所屬領域」把館藏分組，順序以最先出現的館藏為準。
 * 只有一個館藏的領域不成組，介面直接列出該館藏。
 */
export function groupByDomain<C extends Pick<Collection, 'domain'>>(collections: C[]): { groups: DomainGroup<C>[]; singles: C[] } {
  const byDomain = new Map<string, C[]>()
  for (const c of collections) byDomain.set(c.domain.trim(), [...(byDomain.get(c.domain.trim()) ?? []), c])
  const grouped = (d: string) => d !== '' && byDomain.get(d)!.length > 1
  return {
    groups: [...byDomain].filter(([d]) => grouped(d)).map(([domain, list]) => ({ domain, collections: list })),
    singles: collections.filter((c) => !grouped(c.domain.trim())),
  }
}

/** 網址以領域中任一館藏的 ID 代表整個領域，切換語言或改領域名稱後仍有效 */
export const domainHref = (group: DomainGroup<Pick<Collection, 'id'>>) => `/library?domain=${group.collections[0].id}`
export const domainOf = <C extends Pick<Collection, 'id'>>(groups: DomainGroup<C>[], collectionId: string | null | undefined) =>
  collectionId ? groups.find((g) => g.collections.some((c) => c.id === collectionId)) : undefined
