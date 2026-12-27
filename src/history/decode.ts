/** 把一個年代的疆界檔（TopoJSON 位元組）解析、解碼並投影。在 Worker 執行；不支援 Worker 時由主執行緒執行同一段程式。 */
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import { pack, toPolygons, type Packed } from './shape'

/** i 是名稱編號，a、b 是資料集年份，m 是所屬上層組合的名稱編號 */
export interface Row { i: number; a: number; b: number; m?: number[] }
export interface Decoded { rows: Row[]; packed: Packed }

export function decodeChunk(bytes: ArrayBuffer): Decoded {
  const topology = JSON.parse(new TextDecoder().decode(bytes)) as Topology<{ p: GeometryCollection<Row> }>
  const { features } = feature(topology, topology.objects.p)
  return { rows: features.map((f) => f.properties), packed: pack(features.map((f) => toPolygons(f.geometry as never))) }
}
