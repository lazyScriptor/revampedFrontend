export type GeeMode = 'rest' | 'out' | 'back' | 'late' | 'paid' | 'repair' | 'missing' | 'calling' | 'loading' | 'asleep'
export class Gee {
  constructor(el: Element, options?: { size?: number; mode?: GeeMode; tiny?: boolean; still?: boolean; on?: Partial<Record<string, (mode?: GeeMode) => void>> })
  svg: SVGSVGElement
  running: boolean
  /** Seconds lived, and when the present blink ends. */
  t: number
  blinkUntil: number
  /** At rest, keep the piece home instead of sending it out. */
  stay?: boolean
  /** Eyes shut for as long as this is true. */
  shut?: boolean
  pointer: { x: number; y: number } | null
  set(mode: GeeMode): this
  poke(angle?: number): void
  start(): this
  stop(): this
}
