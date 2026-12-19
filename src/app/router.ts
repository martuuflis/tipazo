export type Route = 'intro' | 'dibujar' | 'probar' | 'descarga'

const ROUTES: Route[] = ['intro', 'dibujar', 'probar', 'descarga']

export function currentRoute(): Route {
  const name = location.hash.replace(/^#\/?/, '') as Route
  return ROUTES.includes(name) ? name : 'intro'
}

export function go(route: Route) {
  const hash = route === 'intro' ? '#/' : `#/${route}`
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'))
  else location.hash = hash
}
