type Child = Node | string | null | undefined | false
type Props = Record<string, unknown> & { class?: string; style?: Partial<CSSStyleDeclaration> | string }

/** Crea un elemento con atributos, eventos (onclick…) y hijos. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null = null, ...children: Child[]) {
  const el = document.createElement(tag)
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue
      if (key === 'class') el.className = String(value)
      else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value)
      else if (key.startsWith('on') && typeof value === 'function') {
        el.addEventListener(key.slice(2).toLowerCase(), value as EventListener)
      } else if (key in el && typeof value !== 'string') {
        ;(el as unknown as Record<string, unknown>)[key] = value
      } else el.setAttribute(key, value === true ? '' : String(value))
    }
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c)
  return el
}

/** Fila de agujeros de la hoja de anillas. */
export function sheetHoles() {
  const hole = () => h('span', { class: 'holes__hole' })
  const pair = () => h('span', { class: 'holes__pair' }, hole(), hole())
  return h('div', { class: 'holes', 'aria-hidden': 'true' }, hole(), pair(), hole(), pair(), hole())
}

/** Hoja de carpeta con agujeros y etiqueta en mono (cabecera de 93 px). */
export function sheetHeader(label: string | Node) {
  return [sheetHoles(), h('div', { class: 'sheet-label' }, label)]
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** ¿Móvil o tableta táctil? (para decidir «Enviármela al ordenador» frente a «Descargar»). */
export const isTouchDevice = () => window.matchMedia('(pointer: coarse)').matches

export function isMacLike() {
  const p = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? ''
  return /mac|iphone|ipad|ipod/i.test(p) || /Mac OS X|iPhone|iPad/.test(navigator.userAgent)
}
