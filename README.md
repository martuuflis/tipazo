# Tipazo

Crea tu propia fuente tipográfica dibujando cada letra a mano y descárgala en `.otf`.

Tipazo es una web app que funciona entera en el navegador, sin cuentas ni backend: dibujas los 99 caracteres con el dedo, el ratón o el Apple Pencil, la pruebas escribiendo y te llevas un archivo `.otf` listo para instalar.

**Web:** https://martuuflis.github.io/tipazo/

> El diseño y el comportamiento de referencia están en [`design/`](design/): `README.md` (aspecto) e `IMPLEMENTACION.md` (cómo funciona).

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

- `index.html` y `src/main.ts`: arranque y navegación por hash (`#/`, `#/dibujar`, `#/probar`, `#/descarga`).
- `src/app/`: juego de caracteres (99 por dibujar), estado y guardado del progreso en IndexedDB.
- `src/screens/`: las pantallas (intro, dibujar, probar, descarga) y las hojas que suben (índice, cómo instalarla).
- `src/font/`: generación de la fuente con [opentype.js](https://github.com/opentypejs/opentype.js) y [perfect-freehand](https://github.com/steveruizok/perfect-freehand): contornos, espaciado automático, letras acentuadas, ligaduras y vista previa con `FontFace`.
- `src/ui/`: piezas comunes (hoja, barra «Listo» sobre el teclado, miniaturas de los trazos).
- `src/styles/`: tokens de diseño como variables CSS y estilos.
- `design/`: el diseño de referencia y las maquetas. Abre `design/pantallas/01-intro.html` para navegarlas.

## Publicación

Cada push a `main` compila el proyecto y lo publica en GitHub Pages con el workflow `.github/workflows/deploy.yml`.
