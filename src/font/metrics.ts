/**
 * Medidas de la fuente (design/IMPLEMENTACION.md §5 y §7).
 * unitsPerEm 1000 y 1 casilla de 26 px = 62,5 unidades, con la base en y = 0.
 */
export const UNITS_PER_EM = 1000
export const CELL_PX = 26
export const CELL_UNITS = 62.5
export const CAP_HEIGHT = 10 * CELL_UNITS // 625
export const X_HEIGHT = 6 * CELL_UNITS // 375
export const DESCENDER = -6 * CELL_UNITS // −375
export const ASCENDER = CAP_HEIGHT

/** Grosor del trazo en píxeles de pantalla sobre casillas de 26 px (como en las maquetas). */
export const STROKE_PX = 9.5
/** El mismo grosor en unidades de la fuente. */
export const STROKE_UNITS = (STROKE_PX / CELL_PX) * CELL_UNITS

/** Margen lateral base, proporcional a la altura de la x. Las letras redondas llevan algo menos. */
export const SIDE_BEARING = Math.round(X_HEIGHT * 0.14)
export const ROUND_SIDE_BEARING = Math.round(SIDE_BEARING * 0.7)
export const ROUND_CHARS = new Set([...'OCGQDoceadbpqgsS0369@'])

/** Stepper «Espacio entre letras»: de −2 a +2, 20 unidades por paso. */
export const TRACKING_STEP = 20
export const TRACKING_MIN = -2
export const TRACKING_MAX = 2
