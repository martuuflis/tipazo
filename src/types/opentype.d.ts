// Declaración mínima de la parte de opentype.js que usa Tipazo.
declare module 'opentype.js' {
  export class Path {
    commands: unknown[]
    moveTo(x: number, y: number): void
    lineTo(x: number, y: number): void
    curveTo(x1: number, y1: number, x2: number, y2: number, x: number, y: number): void
    quadraticCurveTo(x1: number, y1: number, x: number, y: number): void
    close(): void
  }

  export interface GlyphOptions {
    name: string
    unicode?: number
    unicodes?: number[]
    advanceWidth: number
    path: Path
  }

  export class Glyph {
    constructor(options: GlyphOptions)
    index: number
  }

  export interface FontOptions {
    familyName: string
    styleName: string
    unitsPerEm: number
    ascender: number
    descender: number
    glyphs: Glyph[]
    postScriptName?: string
    fullName?: string
    weightClass?: number
    designer?: string
    designerURL?: string
    manufacturer?: string
    manufacturerURL?: string
    copyright?: string
    version?: string
    description?: string
  }

  export class Font {
    constructor(options: FontOptions)
    substitution: {
      add(feature: string, sub: { sub: number[]; by: number }, script?: string, language?: string): void
    }
    tables: Record<string, Record<string, unknown>>
    toArrayBuffer(): ArrayBuffer
  }

  const opentype: { Font: typeof Font; Glyph: typeof Glyph; Path: typeof Path }
  export default opentype
}
