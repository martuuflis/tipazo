import { CHARS, TOTAL_TO_DRAW } from './charset.ts'
import { idbGet, idbSet } from './db.ts'

/** Punto en unidades de la fuente: x desde el centro del lienzo, y hacia arriba desde la línea base. */
export type Point = [number, number]
export type Stroke = Point[]

export interface TipazoState {
  /** Trazos dibujados por carácter. */
  glyphs: Record<string, Stroke[]>
  /** Carácter que se está dibujando (índice en CHARS). */
  current: number
  /** Ajuste global del espacio entre letras, de −2 a +2. */
  tracking: number
  /** Nombre de la fuente tal como lo escribe la persona (vacío = valor por defecto). */
  fontName: string
  sampleText: string
  /** Última modificación (ISO). */
  updatedAt: string
}

export const DEFAULT_FONT_NAME = 'Tipazo Sans'
export const DEFAULT_SAMPLE_TEXT = 'El veloz murciélago hindú comía feliz cardillo y kiwi.'

const KEY = 'state'

function initialState(): TipazoState {
  return {
    glyphs: {},
    current: 0,
    tracking: 0,
    fontName: DEFAULT_FONT_NAME,
    sampleText: DEFAULT_SAMPLE_TEXT,
    updatedAt: new Date().toISOString(),
  }
}

type Listener = () => void

class Store {
  state: TipazoState = initialState()
  /** Cambia con cada cambio de trazos: sirve para no regenerar la fuente sin necesidad. */
  revision = 0
  private listeners = new Set<Listener>()
  /** Pila de deshacer por carácter (solo en memoria). */
  private history = new Map<string, Stroke[][]>()

  async load() {
    try {
      const saved = await idbGet<Partial<TipazoState>>(KEY)
      if (saved) this.state = { ...initialState(), ...saved }
    } catch {
      // Sin IndexedDB (p. ej. navegación privada antigua): se trabaja en memoria.
    }
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private persist() {
    idbSet(KEY, this.state).catch(() => {})
    this.listeners.forEach((fn) => fn())
  }

  update(patch: Partial<TipazoState>) {
    this.state = { ...this.state, ...patch, updatedAt: new Date().toISOString() }
    this.persist()
  }

  strokesOf(char: string): Stroke[] {
    return this.state.glyphs[char] ?? []
  }

  private writeStrokes(char: string, strokes: Stroke[]) {
    const glyphs = { ...this.state.glyphs }
    if (strokes.length) glyphs[char] = strokes
    else delete glyphs[char]
    this.revision++
    this.update({ glyphs })
  }

  private pushHistory(char: string) {
    const stack = this.history.get(char) ?? []
    stack.push(this.strokesOf(char))
    this.history.set(char, stack)
  }

  addStroke(char: string, stroke: Stroke) {
    this.pushHistory(char)
    this.writeStrokes(char, [...this.strokesOf(char), stroke])
  }

  clear(char: string) {
    if (!this.strokesOf(char).length) return
    this.pushHistory(char)
    this.writeStrokes(char, [])
  }

  canUndo(char: string) {
    return (this.history.get(char)?.length ?? 0) > 0 || this.strokesOf(char).length > 0
  }

  undo(char: string) {
    const stack = this.history.get(char)
    if (stack?.length) this.writeStrokes(char, stack.pop()!)
    else this.writeStrokes(char, this.strokesOf(char).slice(0, -1))
  }

  isDrawn(char: string) {
    return this.strokesOf(char).length > 0
  }

  get drawnCount() {
    return CHARS.filter((c) => this.isDrawn(c.char)).length
  }

  get progress() {
    return Math.round((this.drawnCount / TOTAL_TO_DRAW) * 100)
  }

  get allDrawn() {
    return this.drawnCount === TOTAL_TO_DRAW
  }

  /** Nombre que se usa: el escrito o, si está vacío, «Tipazo Sans». */
  get fontName() {
    return this.state.fontName.trim() || DEFAULT_FONT_NAME
  }

  get hasProgress() {
    return this.drawnCount > 0
  }

  /** Primer carácter pendiente según el orden del índice, o −1 si están todos. */
  firstPending(except = -1): number {
    return CHARS.findIndex((c, i) => i !== except && !this.isDrawn(c.char))
  }

  /** Último carácter dibujado (para marcar «actual» en el índice desde Probar y Descarga). */
  lastDrawn(): number {
    for (let i = CHARS.length - 1; i >= 0; i--) if (this.isDrawn(CHARS[i].char)) return i
    return 0
  }

  reset() {
    this.state = initialState()
    this.history.clear()
    this.revision++
    this.persist()
  }
}

export const store = new Store()
