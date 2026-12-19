/** Juego de caracteres de Tipazo: 99 por dibujar (ver design/README.md). */

export type GroupId = 'mayusculas' | 'minusculas' | 'numeros' | 'signos' | 'tildes' | 'ligaduras'

export interface CharGroup {
  id: GroupId
  label: string
  /** Nombre en singular para la cabecera de la pantalla de dibujo («A · mayúscula»). */
  singular: string
  chars: string[]
}

const range = (s: string) => [...s]

export const GROUPS: CharGroup[] = [
  { id: 'mayusculas', label: 'Mayúsculas', singular: 'mayúscula', chars: range('ABCDEFGHIJKLMNÑOPQRSTUVWXYZ') },
  { id: 'minusculas', label: 'Minúsculas', singular: 'minúscula', chars: range('abcdefghijklmnñopqrstuvwxyz') },
  { id: 'numeros', label: 'Números', singular: 'número', chars: range('0123456789') },
  { id: 'signos', label: 'Signos', singular: 'signo', chars: range('.,;:!?¡¿\'"()-@&/%€$+=*#') },
  { id: 'tildes', label: 'Tildes', singular: 'tilde', chars: ['´', '¨'] },
  { id: 'ligaduras', label: 'Ligaduras', singular: 'ligadura', chars: ['fi', 'fl', 'ff', 'll', 'rr', 'ch', 'qu', 'de', 'la', 'es'] },
]

export interface CharInfo {
  char: string
  index: number
  group: CharGroup
}

export const CHARS: CharInfo[] = GROUPS.flatMap((group) => group.chars.map((char) => ({ char, group, index: 0 }))).map(
  (info, index) => ({ ...info, index }),
)

export const TOTAL_TO_DRAW = CHARS.length // 99

/** Letras acentuadas que se generan solas a partir de la letra base y la tilde dibujada. */
export interface Composite {
  char: string
  base: string
  mark: '´' | '¨'
}

export const COMPOSITES: Composite[] = [
  ...range('aeiouAEIOU').map((base): Composite => ({ char: (base + '\u0301').normalize('NFC'), base, mark: '´' })),
  { char: 'ü', base: 'u', mark: '¨' },
  { char: 'Ü', base: 'U', mark: '¨' },
]

export const TOTAL_IN_FONT = TOTAL_TO_DRAW + COMPOSITES.length // 111

export function charByIndex(i: number): CharInfo {
  return CHARS[Math.max(0, Math.min(CHARS.length - 1, i))]
}

export function indexOfChar(char: string): number {
  return CHARS.findIndex((c) => c.char === char)
}

export function codePointLabel(char: string): string {
  return [...char].map((c) => 'U+' + c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')).join(' ')
}
