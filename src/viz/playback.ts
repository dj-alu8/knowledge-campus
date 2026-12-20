/** 與框架無關的播放控制器 */
export interface PlaybackState { index: number; length: number; playing: boolean; speed: number }

export const SPEEDS = [0.5, 1, 1.5, 2, 3]
const BASE_DELAY = 1600

export function createPlayback(length = 0) {
  let state: PlaybackState = { index: 0, length, playing: false, speed: 1 }
  let timer: ReturnType<typeof setTimeout> | undefined
  const listeners = new Set<() => void>()

  const set = (patch: Partial<PlaybackState>) => {
    state = { ...state, ...patch }
    clearTimeout(timer)
    if (state.playing) timer = setTimeout(tick, BASE_DELAY / state.speed)
    listeners.forEach((l) => l())
  }
  const tick = () => {
    const index = Math.min(state.index + 1, state.length - 1)
    set({ index, playing: index < state.length - 1 })
  }
  const seek = (index: number) => set({ index: Math.max(0, Math.min(index, state.length - 1)), playing: false })

  return {
    getState: () => state,
    subscribe(l: () => void) {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    /** 已經在最後一步時，播放會從頭開始 */
    play() {
      if (state.length < 2) return
      set({ playing: true, index: state.index >= state.length - 1 ? 0 : state.index })
    },
    pause: () => set({ playing: false }),
    next: () => seek(state.index + 1),
    prev: () => seek(state.index - 1),
    reset: () => seek(0),
    seek,
    setSpeed: (speed: number) => set({ speed }),
    load: (n: number) => set({ index: 0, length: n, playing: false }),
    destroy: () => { clearTimeout(timer); state = { ...state, playing: false } },
  }
}
export type Playback = ReturnType<typeof createPlayback>
