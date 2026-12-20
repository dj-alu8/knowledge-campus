import type { VizPlugin } from './types'

/** 新增視覺化只需要在 plugins/ 放一個檔案，檔名就是 pluginId */
const modules = import.meta.glob<{ default: VizPlugin }>('./plugins/*.ts')
const loaders = new Map(Object.entries(modules).map(([path, load]) => [path.slice('./plugins/'.length, -'.ts'.length), load]))

export const pluginIds = [...loaders.keys()].sort()

export async function loadPlugin(id: string): Promise<VizPlugin | null> {
  const load = loaders.get(id)
  return load ? (await load()).default : null
}
