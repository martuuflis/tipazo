# Tipazo — guía de implementación

Este documento dice **cómo debe funcionar** la app. El aspecto visual está en `README.md` y en las maquetas de `pantallas/` (o `design/`). Si una maqueta y este documento se contradicen en comportamiento, manda este documento.

---

---

## 0. Fidelidad visual (OBLIGATORIO, leer antes que nada)

Las maquetas de `design/pantallas/` son **exactamente** las pantallas de la pestaña «Final» del diseño. Son la fuente de verdad visual, **no el README**. La implementación actual se ha alejado de ellas y hay que corregirla.

Reglas:

1. **Portar, no reinterpretar.** Cada pantalla se construye copiando la estructura, las medidas, los colores, las tipografías, los textos y las posiciones de su maqueta. Se pueden pasar los estilos en línea a clases y tokens CSS, pero el resultado tiene que ser **idéntico píxel a píxel** a 390 × 844.
2. **No inventar** elementos, botones, textos, iconos ni espaciados que no estén en la maqueta. Por ejemplo, en Dibujar el botón «◄ [carácter anterior]» (con borde, a la izquierda del rojo) solo aparece cuando hay un carácter anterior, como en `03`. En la A, que es el primero, no aparece (`02`). Si la lógica de §2–§9 necesita un elemento que no está dibujado, pregunta antes de añadirlo.
3. **Textos literales.** Copia los textos tal cual están en la maqueta, mayúsculas, tildes y signos incluidos.
4. **Comprobación visual obligatoria.** Para cada pantalla de la tabla de abajo:
   - Abre la maqueta y la pantalla implementada en el mismo estado, con Playwright a 390 × 844.
   - Saca una captura de las dos.
   - Compáralas (diff de píxeles o una al lado de la otra) y corrige hasta que coincidan.
   - Guarda las capturas en `design/check/` como `NN-maqueta.png`, `NN-app.png` y `NN-diff.png`.

   No des una pantalla por terminada sin esta comprobación.

| Maqueta | Estado de la app que hay que reproducir |
|---|---|
| `01-intro.html` | Intro sin progreso (animación en un fotograma fijo, usando `animation-delay` negativo y en pausa para que coincida) |
| `02-dibujar-vacio.html` | Dibujar «A · MAYÚSCULA» sin trazo |
| `03-dibujar-con-trazo.html` | Dibujar «g · minúscula» con un trazo de prueba |
| `04-indice.html` | Índice abierto sobre Dibujar |
| `05-probar-entrada.html` | Probar al entrar |
| `06-probar-escribiendo.html` | Probar con el teclado abierto (simula la altura del teclado como en la maqueta) |
| `07-probar-listo.html` | Probar después de «Listo» |
| `08-descarga.html` | Descarga en móvil |
| `09-nombre-editando.html` | Descarga editando el nombre |
| `10-nombre-vacio.html` | Descarga con el nombre vacío |
| `11-instalar-mac.html` | Hoja de instalación, Mac |
| `12-instalar-windows.html` | Hoja de instalación, Windows |

5. **Lo que sí se puede cambiar respecto a la maqueta:** el teclado dibujado (en la app es el del sistema), el trazo de ejemplo (en la app es el de la persona) y la fuente de vista previa (en la app es la generada; en la maqueta es Caveat). Todo lo demás, igual.

## 1. Principios

- Sin cuentas y sin backend: todo ocurre en el navegador.
- El progreso se guarda solo en el dispositivo (IndexedDB) y se guarda al momento, después de cada trazo.
- Móvil primero, en vertical (390 × 844 de referencia). También tiene que funcionar en iPad con Apple Pencil y en escritorio con ratón.
- Un solo peso de fuente.
- Se automatiza todo lo posible: espaciado, letras acentuadas, espacio y exportación.
- La interfaz está en español.
- Fuera de alcance: cuentas, varios pesos, iconos y alternativas estilísticas.

## 2. Orden de los caracteres (99 por dibujar)

El orden del índice es el orden del flujo. Se dibujan siempre en este orden, salvo que la persona salte a otro carácter desde el índice.

1. **Mayúsculas (27):** A B C D E F G H I J K L M N Ñ O P Q R S T U V W X Y Z
2. **Minúsculas (27):** a b c d e f g h i j k l m n ñ o p q r s t u v w x y z
3. **Números (10):** 0 1 2 3 4 5 6 7 8 9
4. **Signos (23):** . , ; : ! ? ¡ ¿ ' " ( ) - @ & / % € $ + = * #
5. **Tildes (2):** ´ ¨
6. **Ligaduras (10, obligatorias):** fi fl ff ll rr ch qu de la es

Se generan automáticamente, sin dibujarlas:
- Las 12 acentuadas: Á É Í Ó Ú Ü á é í ó ú ü.
- El espacio.

La fuente final tiene 111 glifos más el espacio.

Cada carácter tiene una etiqueta con el formato «A · MAYÚSCULA», «g · minúscula», «7 · número», «¿ · signo», «´ · tilde» o «fi · ligadura».

## 3. Mapa de navegación

```
Intro ──Empezar──▶ Dibujar (primer carácter pendiente) ──Siguiente──▶ … ──▶ Dibujar (último: «es»)
  │                    ▲   │                                                     │
  │                    │   └──índice ▲──▶ Índice (hoja encima) ──toca un carácter─┘
  │                    │                                                         │
  └─Seguir donde lo dejaste (si hay progreso)                                    ▼
                                                                              Probar
                                                     ┌──Seguir dibujando◀──────┤
                                                     │                         │ Descargar
                                                     ▼                         ▼
                                                  Dibujar                  Descarga ──¿Cómo instalo?──▶ Hoja Mac/Windows
```

### Intro (`01-intro`)
- La animación se repite en bucle (ver §9).
- **«Empezar a dibujar ►»** lleva a Dibujar con el **primer carácter pendiente**: la **A mayúscula** si no hay progreso.
- **«Seguir donde lo dejaste ►»** solo aparece si hay progreso guardado y lleva al primer carácter pendiente. Con progreso, el botón rojo pasa a ser este, y «Empezar de cero» queda como enlace secundario, con confirmación.
- **Transición a Dibujar:**
  1. Título, entradilla y pie suben unos 24 px y se desvanecen (0,3 s).
  2. La hoja con agujeros sube hasta arriba de la pantalla (0,65 s, `cubic-bezier(.65,0,.35,1)`).
  3. La animación se desvanece y, al llegar arriba, aparece el lienzo de dibujo.

  Con `prefers-reduced-motion` se pasa sin animación.

### Dibujar (`02`, `03`)
- **Arriba, en la franja de la hoja:** la etiqueta del carácter, por ejemplo «A · MAYÚSCULA».
- **Dentro de la cuadrícula:** solo el lienzo, las guías y las acciones a mano «deshacer» y «borrar», desactivadas (en gris) mientras no haya trazo.
- **Abajo, fuera de la cuadrícula:**
  - Botón con borde **«◄ [anterior]»** a la izquierda del rojo, que vuelve al carácter anterior en el orden. No aparece en la A.
  - Botón rojo **«Siguiente: B · mayúscula ►»**: guarda el carácter y avanza al siguiente **pendiente** según el orden del §2, saltándose los que ya están hechos. Está desactivado mientras el lienzo esté vacío.
  - En el último carácter pendiente, el botón pasa a ser **«Probar tu fuente ►»** y lleva a Probar.
  - Línea de progreso en mono: «MAYÚSCULAS 07/27 · 34/99 · 34 %».
  - **«índice ▲»**, que abre el índice.
- Redibujar un carácter ya hecho: se entra desde el índice, aparece su trazo, y «borrar» o «deshacer» lo modifican. Al pulsar Siguiente se sigue por el primer pendiente.

### Índice (`04`): accesible desde todas las pantallas del proceso
- **Desde dónde se abre:**
  - Dibujar: «índice ▲».
  - Probar y Descarga: un enlace «índice» en la línea de enlaces secundarios.
- **Formato:** hoja lisa que sube por encima de la pantalla actual, que queda visible arriba en una franja.
- **Contenido:**
  - Título en serif y una frase de estado.
  - Tarjeta con el carácter actual y una barra de progreso.
  - Tabla por grupos con el recuento de cada uno.
- **Estado de cada celda:**
  - Hecho: el trazo de la persona, en rojo.
  - Actual: rodeado a mano en rojo.
  - Pendiente: en serif gris.
- **Al tocar cualquier celda** se cierra el índice y se abre Dibujar con ese carácter.
- **Se cierra con:**
  - «◄ Volver a la [carácter actual]»
  - un toque en la franja de arriba
  - deslizar hacia abajo
  - la tecla Esc
- **Desde Probar y Descarga**, la celda «actual» es la última dibujada.

### Probar (`05`, `06`, `07`)
- **Se llega:**
  - automáticamente al terminar el último carácter;
  - desde el índice, cuando ya están todos hechos (botón «Probar tu fuente ►» al final del índice).
- **Al entrar** (`05`):
  - El teclado está **cerrado**.
  - La frase de prueba ya está escrita con la fuente: «El veloz murciélago hindú comía feliz cardillo y kiwi.»
  - Etiqueta: «Tu letra · toca el texto para escribir».
  - Abajo:
    - stepper de **espacio entre letras**: − valor +, de −2 a +2 en pasos de 1, con «Restablecer» desactivado cuando el valor es 0;
    - **«Descargar .otf ↓»** en rojo;
    - «◄ Seguir dibujando» y «índice».
- **Al tocar el texto** (`06`):
  - Se abre el teclado.
  - Se ocultan todas las acciones.
  - Encima del teclado queda solo una barra fina con el enlace **«Listo»**. No hay ajuste de espaciado mientras se escribe.
- **Salir del teclado** (`07`): con «Listo», la tecla de intro (`enterkeyhint="done"`, que cierra en vez de hacer salto de línea), un toque fuera del texto o deslizando hacia abajo. Vuelven las acciones y el texto escrito se conserva.
- **Texto en directo:** el texto se pinta con la fuente generada en el momento (§8, `FontFace` a partir del buffer) y el espaciado se aplica al instante.

### Descarga (`08`, `09`, `10`)
- **Nombre:** campo «Nombre de la fuente» con el valor por defecto **«Tipazo Sans»**.
  - Al editarlo (`09`), la tecla de intro es «OK» y encima del teclado hay un enlace «Listo».
  - Si se borra entero (`10`), «Tipazo Sans» aparece como placeholder y es el nombre que se usa.
- **Vista previa:** el nombre escrito con la fuente generada, grande y en rojo sobre renglones, con la nota a mano «¡en exclusiva!».
- **Acciones en móvil** (detectar `navigator.canShare({ files })`):
  - **«Enviármela al ordenador ↗»** en rojo: `navigator.share({ files: [otf] })` abre la hoja de compartir del sistema (AirDrop, correo, WhatsApp, Archivos o Drive).
  - **«Compartir ↗»**: comparte una **imagen** (PNG generado en un canvas con el nombre escrito en su letra y «Haz la tuya ►») y la URL de la app. **No comparte el .otf.**
  - **«¿Cómo instalo? ▲»**: abre la hoja de instalación.
  - Enlaces: «Descargar aquí ↓» (descarga directa), «Crear otra fuente» e «índice».
- **Acciones en escritorio:** el botón rojo es **«Descargar .otf ↓»** y no aparece «Enviármela al ordenador».
- **«Crear otra fuente»:** pide confirmación y, si se acepta, empieza de cero. Antes de borrar el progreso, avisa de que hay que descargar la fuente actual.
- **Nombre del archivo:** el nombre sin espacios ni acentos + `-Regular.otf`. Por ejemplo, `TipazoSans-Regular.otf`.

### Cómo instalarla (`11`, `12`)
- Hoja lisa con un selector **Mac / Windows**, que por defecto marca el sistema detectado.
- Cuatro pasos numerados para cada sistema.
- Nota: «¿Estás en el móvil? Compártela contigo y ábrela en el ordenador.»
- Se cierra con «Entendido», un toque arriba o deslizando hacia abajo.

## 4. Patrón de hoja (bottom sheet)

El índice, la instalación y cualquier hoja nueva usan el mismo componente:

- Fondo `#F6F5F2`, fila de agujeros, línea discontinua y título en serif.
- Contenido en tablas con filetes finos y etiquetas en mono.
- Por encima asoma la pantalla de debajo, con un velo muy suave.
- Se cierra con el botón propio, un toque en el velo, deslizar hacia abajo o Esc.
- Al abrir mueve el foco a la hoja y lo devuelve al cerrar, con `role="dialog"` y `aria-modal`.
- Animación: sube desde abajo en unos 0,35 s, o sin animación con reduced motion.

## 5. Lienzo y guías

- **Cuadrícula:** casillas de 26 px.
- **Guías, en casillas desde la base:**
  - Mayúsculas: +10 (discontinua)
  - Altura de la x: +6 (discontinua)
  - Base: 0 (continua)
  - Descendentes: −6 (discontinua)

  Cada guía lleva una etiqueta pequeña en mono a la izquierda. Todas caen sobre líneas de la cuadrícula y el conjunto va centrado en el lienzo.
- **Métricas de la fuente:** unitsPerEm 1000, con 1 casilla = 62,5 unidades.
  - ascender = capHeight = 625
  - xHeight = 375
  - descender = −375
- **Guías que se resaltan por grupo:**
  - Mayúsculas y números: mayúsculas y base.
  - Minúsculas y ligaduras: x, base y descendentes.
  - Signos y tildes: todas, en gris.
- **Trazo:**
  - Pointer Events con `touch-action: none` en el lienzo.
  - Si llega un `pointerType: "pen"`, se ignoran los toques de dedo mientras dure (rechazo de la palma).
  - Grosor fijo y redondeado, color bermellón `#D9472B`.
  - Suavizado tipo perfect-freehand, sin presión para mantener un solo peso.
- **Guardado:**
  - Cada carácter se guarda como lista de trazos (puntos) en IndexedDB, con autoguardado.
  - Pila de deshacer por carácter.

## 6. Progreso y persistencia

- **Estado guardado** (IndexedDB):
  - trazos de cada carácter
  - carácter actual
  - nombre de la fuente
  - espaciado
  - fecha
- La barra y los recuentos se calculan siempre a partir de los caracteres con trazo.
- **Al volver a abrir la app:** se muestra la intro con «Seguir donde lo dejaste».

## 7. Generación de la fuente

- **Librería:** opentype.js.
- **Contornos:** cada trazo se convierte en contorno (la expansión de perfect-freehand da un polígono) y se simplifica a curvas. Las coordenadas se convierten de casillas a unidades con la base en y = 0.
- **Espaciado automático:**
  - Márgenes laterales calculados a partir de la caja de cada glifo: un valor base proporcional a la altura de la x, algo menor en letras redondas.
  - El stepper de Probar suma o resta un tracking global de 20 unidades por paso.
  - Kerning básico automático para pares con mucho hueco (Va, To, Ty…), opcional en una primera versión.
- **Letras acentuadas:** se componen con la base más la tilde dibujada, centrada sobre la caja de la letra.
  - Minúsculas: un poco por encima de la x.
  - Mayúsculas: por encima de la altura de mayúsculas, escalada al 85 %.
  - «í» usa la «ı» sin punto, que se genera quitando el trazo del punto de la «i» (el segundo trazo, o el más pequeño por encima de la x).
- **Espacio:** el 60 % del ancho de avance de la «n».
- **Ligaduras:** glifos propios con la feature `liga` en GSUB.
- **Nombre interno:** el nombre de familia es el que elige la persona, con estilo «Regular».

## 8. Vista previa con la propia fuente

En Probar y Descarga, la fuente se genera en memoria y se carga con `new FontFace(nombre, arrayBuffer)` para pintar los textos. Se regenera al cambiar el espaciado, con debounce.

## 9. Animación de la intro

Bucle de unos 29 s:

1. Se dibujan las letras de «Tipazo» trazo a trazo (1,8 s por letra), cada una centrada en un cuadrado cuadriculado.
2. Pausa de 0,6 s.
3. El cuadrado se desliza a la izquierda (1 s) **por fuera del área**, sin sombra, como un pósit que se va, y debajo espera el siguiente cuadrado en blanco.
4. Después de la «o» aparece la hoja con renglones, del mismo color que la hoja.
5. Parpadea un cursor y se escribe «Tipazo» a máquina, letra a letra, en Caveat bold de unos 84 px, centrado y apoyado en el renglón.
6. Pausa con el cursor parpadeando.
7. El primer cuadrado entra deslizándose desde la derecha, tapa el texto y vuelve a empezar.

Detalles técnicos:
- Las letras se revelan cambiando el `color`, no la opacidad, para que la Caveat no se recorte.
- Con `prefers-reduced-motion` se muestra un solo fotograma estático.

## 10. Reglas de interfaz (no romper)

- Dentro de la cuadrícula o de los renglones solo va lo que se dibuja o se escribe, más las acciones escritas a mano (deshacer, borrar, notas). Los botones, etiquetas y el progreso van fuera, en el papel de la hoja.
- Un único botón rojo por pantalla. El resto, botones con borde o enlaces en mono.
- Sin iconos decorativos. Solo flechas tipográficas: ► ◄ ▲ ↓ ↗.
- Áreas táctiles de 44 px como mínimo y contraste AA en los textos.
- Textura de grano de papel en el fondo de página. Las hojas son lisas.

## 11. Pendiente de decidir

- Si se permite saltar un carácter sin dibujarlo, ahora mismo «Siguiente» está desactivado. Y qué pasa entonces al exportar si falta alguno.
- Kerning por pares más allá del tracking global.
- Hoja intermedia «Pásala a tu ordenador» en móvil, diseñada pero fuera de la pestaña Final.
- Guardar varias fuentes en el dispositivo o solo una.
