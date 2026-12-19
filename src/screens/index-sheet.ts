import { CHARS, GROUPS, codePointLabel, type CharInfo } from '../app/charset.ts'
import { go } from '../app/router.ts'
import { store } from '../app/store.ts'
import { h } from '../ui/dom.ts'
import { glyphSvg } from '../ui/glyph-svg.ts'
import { openSheet } from '../ui/sheet.ts'

function charLabel(info: CharInfo) {
  return `${info.char} · ${info.group.singular}`
}

/** «Volver a la g», «Volver al 7», «Volver a «¿»». */
function backLabel(info: CharInfo) {
  if (info.group.id === 'mayusculas' || info.group.id === 'minusculas' || info.group.id === 'ligaduras')
    return `◄ Volver a la ${info.char}`
  if (info.group.id === 'numeros') return `◄ Volver al ${info.char}`
  return `◄ Volver a «${info.char}»`
}

export function openIndexSheet(opts: {
  /** Carácter que se marca como actual. */
  current: number
  /** Si se abre desde Dibujar (el botón de cierre vuelve a ese carácter). */
  fromDraw: boolean
  /** Al tocar una celda. Si no se da, se abre Dibujar con ese carácter. */
  onPick?: (index: number) => void
}) {
  const current = CHARS[opts.current]
  const done = store.drawnCount
  const total = CHARS.length

  const status =
    done === 0
      ? 'Todavía no has dibujado ningún carácter.'
      : done === total
        ? 'Están todos. Ya puedes probar tu fuente.'
        : `Llevas ${done} de ${total}. Te faltan ${total - done}.`

  // Tarjeta con el carácter actual y la barra de progreso
  const currentGlyph = store.isDrawn(current.char)
    ? glyphSvg(store.strokesOf(current.char), 55)
    : h('span', { class: 'index-card__serif' }, current.char)
  const card = h(
    'div',
    { class: 'index-card' },
    h('div', { class: 'index-card__glyph' }, currentGlyph),
    h(
      'div',
      { class: 'index-card__info' },
      h('span', { class: 'mono-label index-card__label' }, opts.fromDraw ? 'Ahora' : 'Último dibujado'),
      h('span', { class: 'index-card__name' }, `${charLabel(current)} · ${codePointLabel(current.char)}`),
      h(
        'div',
        {
          class: 'progress-bar',
          role: 'progressbar',
          'aria-valuemin': '0',
          'aria-valuemax': String(total),
          'aria-valuenow': String(done),
          'aria-label': 'Progreso',
        },
        h('span', { style: { width: `${(done / total) * 100}%` } }),
      ),
      h('span', { class: 'mono-label' }, `${done}/${total} · ${store.progress} %`),
    ),
  )

  let sheetClose: () => void = () => {}
  const pick = (index: number) => {
    sheetClose()
    if (opts.onPick) opts.onPick(index)
    else {
      store.update({ current: index })
      go('dibujar')
    }
  }

  const table = h(
    'div',
    { class: 'index-table' },
    ...GROUPS.map((group) => {
      const groupDone = group.chars.filter((c) => store.isDrawn(c)).length
      const pad = (n: number) => String(n).padStart(2, '0')
      return h(
        'div',
        { class: 'index-table__row' },
        h(
          'div',
          { class: 'index-table__head mono-label' },
          h('span', null, group.label),
          h('span', { class: 'index-table__count' }, `${pad(groupDone)}/${pad(group.chars.length)}`),
        ),
        h(
          'div',
          { class: 'index-table__cells' },
          ...group.chars.map((char) => {
            const info = CHARS.find((c) => c.char === char)!
            const drawn = store.isDrawn(char)
            const isCurrent = info.index === opts.current
            const cls = ['index-cell', drawn ? 'is-done' : 'is-pending', isCurrent ? 'is-current' : '', [...char].length > 1 ? 'is-wide' : '']
              .filter(Boolean)
              .join(' ')
            return h(
              'button',
              {
                type: 'button',
                class: cls,
                'aria-label': `${charLabel(info)}${drawn ? ', dibujado' : ', pendiente'}${isCurrent ? ', actual' : ''}`,
                onclick: () => pick(info.index),
              },
              drawn ? glyphSvg(store.strokesOf(char)) : char,
            )
          }),
        ),
      )
    }),
  )

  const backBtn = h('button', { type: 'button', class: 'button-secondary' }, opts.fromDraw ? backLabel(current) : '◄ Volver')
  const footer = h('div', { class: 'stack' })
  if (store.allDrawn && !location.hash.includes('probar')) {
    footer.append(
      h(
        'button',
        { type: 'button', class: 'button-primary', onclick: () => (sheetClose(), go('probar')) },
        'Probar tu fuente',
        h('span', { 'aria-hidden': 'true' }, '►'),
      ),
    )
  }
  footer.append(backBtn)

  const sheet = openSheet({
    top: 100,
    label: 'Índice',
    title: 'Índice',
    subtitle: status,
    body: h('div', null, card, table),
    footer,
  })
  sheetClose = sheet.close
  backBtn.addEventListener('click', sheet.close)
  return sheet
}
