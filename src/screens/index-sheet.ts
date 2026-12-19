import { CHARS, GROUPS } from '../app/charset.ts'
import { go } from '../app/router.ts'
import { store } from '../app/store.ts'
import { h } from '../ui/dom.ts'
import { glyphSvg } from '../ui/glyph-svg.ts'
import { openSheet } from '../ui/sheet.ts'

/** Índice (design/pantallas/04-indice.html): hoja que sube por encima de la pantalla actual. */
export function openIndexSheet(opts: {
  /** Carácter que se marca como actual (rodeado). */
  current: number
  /** Al tocar una celda. Si no se da, se abre Dibujar con ese carácter. */
  onPick?: (index: number) => void
  onClose?: () => void
}) {
  const done = store.drawnCount
  const total = CHARS.length

  const stat = (value: string, label: string, accent = false) =>
    h(
      'div',
      { class: 'index-stats__item' },
      h('span', { class: `index-stats__value${accent ? ' index-stats__value--accent' : ''}` }, value),
      h('span', { class: 'index-stats__label' }, label),
    )

  let close: () => void = () => {}
  const pick = (index: number) => {
    close()
    if (opts.onPick) opts.onPick(index)
    else {
      store.update({ current: index })
      go('dibujar')
    }
  }

  const rows = GROUPS.map((group) => {
    const groupDone = group.chars.filter((c) => store.isDrawn(c)).length
    const pad = (n: number) => String(n).padStart(2, '0')
    return h(
      'div',
      { class: 'index-row' },
      h(
        'div',
        { class: 'index-row__head' },
        h('span', null, group.label),
        h('span', { class: groupDone > 0 ? 'index-row__count--started' : '' }, `${pad(groupDone)}/${pad(group.chars.length)}`),
      ),
      h(
        'div',
        { class: 'index-row__cells' },
        ...group.chars.map((char) => {
          const info = CHARS.find((c) => c.char === char)!
          const isCurrent = info.index === opts.current
          const drawn = store.isDrawn(char) && !isCurrent
          const cls = ['index-cell']
          if ([...char].length > 1) cls.push('index-cell--wide')
          if (isCurrent) cls.push('index-cell--current')
          else if (drawn) cls.push('index-cell--done')
          return h(
            'button',
            {
              type: 'button',
              class: cls.join(' '),
              'aria-label': `${char} · ${info.group.singular}${store.isDrawn(char) ? ', dibujado' : ', pendiente'}${isCurrent ? ', actual' : ''}`,
              onclick: () => pick(info.index),
            },
            drawn ? glyphSvg(store.strokesOf(char)) : char,
          )
        }),
      ),
    )
  })

  const content = h(
    'div',
    { class: 'overlay__content' },
    h('h2', { class: 'overlay__title' }, 'Índice'),
    h('p', { class: 'overlay__subtitle' }, 'Toca un carácter para verlo en detalle'),
    h(
      'div',
      { class: 'index-stats' },
      stat(String(done), 'Dibujados', true),
      stat(String(total - done), 'Faltan'),
      stat(`${store.progress} %`, 'Progreso'),
    ),
    ...rows,
    h('div', { class: 'index-end' }),
  )

  const back = h('button', { type: 'button', class: 'btn-secondary index-back' }, '◄ Volver a dibujar')
  const footer = h('div', { class: 'overlay__footer' })
  // Con todo dibujado, el índice lleva a Probar (§3).
  if (store.allDrawn && !location.hash.includes('probar')) {
    footer.append(
      h(
        'div',
        { style: { display: 'flex' } },
        h('button', { type: 'button', class: 'btn-primary', onclick: () => (close(), go('probar')) }, 'Probar tu fuente', h('span', { 'aria-hidden': 'true' }, '►')),
      ),
    )
  }
  footer.append(h('div', { style: { display: 'flex' } }, back))

  const sheet = openSheet({ top: 100, label: 'Índice', content, footer, onClose: opts.onClose })
  close = sheet.close
  back.addEventListener('click', () => {
    close()
    if (!location.hash.includes('dibujar')) go('dibujar')
  })
  return sheet
}
