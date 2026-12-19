/** Trazos de «Tipazo» para la animación de la intro (copiados de design/pantallas/01-intro.html). */
export interface IntroGlyph {
  char: string
  viewBox: string
  strokes: string[]
}

export const INTRO_GLYPHS: IntroGlyph[] = [
  { char: 'T', viewBox: '1.5 1 200 200', strokes: ['M55 58 Q100 50 148 55', 'M101 57 Q98 105 101 152'] },
  { char: 'i', viewBox: '0.5 11 200 200', strokes: ['M101 94 Q99 122 101 152', 'M100 70 l0.6 0.6'] },
  { char: 'p', viewBox: '5.5 39 200 200', strokes: ['M80 92 Q78 140 77 190', 'M82 106 C94 86 132 88 133 119 C134 150 100 157 80 141'] },
  { char: 'a', viewBox: '4 21 200 200', strokes: ['M128 104 C112 84 78 90 76 121 C74 152 112 157 127 130', 'M129 93 Q126 126 133 152'] },
  { char: 'z', viewBox: '2 21 200 200', strokes: ['M74 94 Q100 90 127 93 Q100 122 73 151 Q102 147 131 152'] },
  { char: 'o', viewBox: '1 20.5 200 200', strokes: ['M104 92 C74 87 67 149 98 152 C129 155 133 97 104 92'] },
]
