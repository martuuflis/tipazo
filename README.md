# Tipazo

Crea tu propia fuente tipográfica dibujando cada letra a mano y descárgala en `.otf`.

Tipazo es una web app que funciona entera en el navegador, sin cuentas ni backend: dibujas los 99 caracteres con el dedo, el ratón o el Apple Pencil, la pruebas escribiendo y te llevas un archivo `.otf` listo para instalar.

**Web:** https://martuuflis.github.io/tipazo/

> Estado: de momento solo está implementada la pantalla de intro. El resto del flujo está diseñado en [`design/`](design/).

## Arrancar en local

Necesitas Node.js 22.12 o superior.

```bash
npm install
npm run dev
```

Abre la URL que muestra Vite (por defecto http://localhost:5173/tipazo/).

Otros comandos:

- `npm run build`: comprueba los tipos y genera la versión de producción en `dist/`.
- `npm run preview`: sirve `dist/` en local para revisarla.

## Estructura

- `index.html`: la página de la app (de momento, la intro).
- `src/styles/tokens.css`: colores, tipografías y medidas del diseño como variables CSS.
- `src/styles/base.css`: estilos comunes (papel, hoja de anillas, botones).
- `src/intro/`: la pantalla de intro y su animación.
- `design/`: el diseño de referencia. Lee [`design/README.md`](design/README.md) para los requisitos del producto, el flujo y el estilo visual, y abre `design/pantallas/01-intro.html` para navegar las maquetas.

## Publicación

Cada push a `main` compila el proyecto y lo publica en GitHub Pages con el workflow `.github/workflows/deploy.yml`.
