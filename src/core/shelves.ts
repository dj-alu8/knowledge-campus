/** 有專屬館藏的知識類型：沒有指定書架時的預設位置 */
import { historyShelf } from './history.ts'
import { landmarkShelf } from './landmark.ts'
import type { KnowledgeType } from './schema.ts'
import { trafficShelf } from './traffic.ts'

export function shelfForType(type: KnowledgeType): { collectionIds: string[]; categoryIds: string[] } | undefined {
  const shelf = historyShelf(type) ?? trafficShelf(type) ?? landmarkShelf(type)
  return shelf ? { collectionIds: [shelf.split('/')[0]], categoryIds: [shelf] } : undefined
}
