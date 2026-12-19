import { h, isMacLike } from '../ui/dom.ts'
import { openSheet } from '../ui/sheet.ts'

type System = 'mac' | 'windows'

function steps(system: System, fileName: string): (string | Node)[][] {
  const file = () => h('em', null, fileName)
  const strong = (t: string) => h('strong', null, t)
  return system === 'mac'
    ? [
        ['Abre la carpeta Descargas.'],
        ['Haz doble clic en ', file(), '.'],
        ['Pulsa ', strong('Instalar fuente'), '.'],
        ['Listo: ya la tienes en Pages, Keynote, Figma y el resto de apps.'],
      ]
    : [
        ['Abre la carpeta Descargas.'],
        ['Haz clic derecho en ', file(), '.'],
        ['Elige ', strong('Instalar'), '.'],
        ['Listo: ya la tienes en Word, PowerPoint, Figma y el resto de apps.'],
      ]
}

/** «Cómo instalarla» (design/pantallas/11-instalar-mac.html y 12-instalar-windows.html). */
export function openInstallSheet(fileName: string) {
  const list = h('ol', { class: 'steps' })
  const tabs = (['mac', 'windows'] as System[]).map((s) =>
    h('button', { type: 'button', class: 'segmented__item', onclick: () => select(s) }, s === 'mac' ? 'Mac' : 'Windows'),
  )

  function select(system: System) {
    tabs.forEach((t, i) => t.setAttribute('aria-pressed', String((i === 0 ? 'mac' : 'windows') === system)))
    list.replaceChildren(
      ...steps(system, fileName).map((parts, i) =>
        h('li', null, h('span', { class: 'steps__n' }, String(i + 1).padStart(2, '0')), h('span', { class: 'steps__text' }, ...parts)),
      ),
    )
  }
  select(isMacLike() ? 'mac' : 'windows')

  const content = h(
    'div',
    { class: 'overlay__content' },
    h('h2', { class: 'overlay__title', id: 'it' }, 'Cómo instalarla'),
    h('p', { class: 'overlay__subtitle install__subtitle' }, 'Se instala una vez y aparece en todas tus apps.'),
    h('div', { class: 'segmented', role: 'group', 'aria-label': 'Sistema' }, ...tabs),
    list,
    h('p', { class: 'install__note' }, '¿Estás en el móvil? Compártela contigo y descárgala en el ordenador.'),
  )
  const done = h('button', { type: 'button', class: 'btn-secondary install__done' }, 'Entendido')
  const sheet = openSheet({
    top: Math.min(300, Math.max(60, window.innerHeight - 544)),
    label: 'Cómo instalarla',
    content,
    footer: h('div', { class: 'install__done-wrap' }, done),
  })
  done.addEventListener('click', sheet.close)
  return { select }
}
