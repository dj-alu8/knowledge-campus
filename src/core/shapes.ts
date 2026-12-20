/** 與框架無關的向量圖元；由 covers/Shapes.tsx 繪製，封面與貓咪插圖共用 */
export type Shape =
  | { t: 'rect'; x: number; y: number; w: number; h: number; rx?: number; fill: string; stroke?: string; sw?: number; o?: number; rot?: number }
  | { t: 'circle'; x: number; y: number; r: number; fill: string; stroke?: string; sw?: number; o?: number }
  | { t: 'path'; d: string; stroke?: string; sw?: number; fill?: string; dash?: string; o?: number }
  | { t: 'text'; x: number; y: number; s: string; size: number; fill: string; o?: number }
  /** 只在 d 的範圍內顯示內容 */
  | { t: 'clip'; d: string; shapes: Shape[] }
  | { t: 'group'; x: number; y: number; k: number; shapes: Shape[] }
