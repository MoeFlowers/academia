# DESIGN.md

Dirección visual del campus. Propuesta por el agente a pedido del dueño ("usa las skills de diseño que quieras"); el dueño la puede corregir aquí.

## Lectura

Una app de estudio personal (tablero diario, lector de lecciones largas, editor que ejecuta código) para un solo desarrollador que estudia todos los días. Estilo de manual técnico o cuaderno de ingeniero.

Dial: ENERGY 2 / RHYTHM 2 / MOTION 2

## Identidad

- **Motivo: el árbol de widgets.** Flutter se piensa como un árbol, así que el campus también. Las conexiones tipo `├─` y `└─` dibujan la Ruta (módulo como nodo, lección como hoja), marcan la entrada activa de la barra lateral y el índice de cada lección. Es el único adorno que se repite.
- **Notas al margen.** En escritorio, las notas de una lección se ubican en el margen derecho, como un libro anotado. En móvil van dentro del texto.

## Color

Dos núcleos neutros (papel y tinta) y un acento por ruta. Los colores de estado solo marcan estado.

| Token | Claro | Oscuro | Para qué |
|---|---|---|---|
| `--paper` | `#F5F2EA` | `#121519` | Fondo. Papel cálido para lectura larga; noche azulada en oscuro. |
| `--paper-raised` | `#FBFAF6` | `#1A1E24` | Paneles: editor, tarjetas de repaso. |
| `--ink` | `#1D1C1A` | `#ECE8DF` | Texto principal. |
| `--ink-soft` | `#55524B` | `#A9A398` | Texto secundario (AA sobre papel en ambos modos). |
| `--line` | `#DDD7CA` | `#2B3038` | Bordes y el trazo del árbol. |
| `--accent` | `#0A5FB4` | `#62B2F2` | Acento de la ruta Flutter: avance, acción principal, nodo activo. |
| `--ok` | `#1F7A3F` | `#5BC27D` | Respuesta correcta, salida esperada. |
| `--err` | `#B42318` | `#F07167` | Error de compilación, respuesta incorrecta. |

Por qué: el azul viene de la identidad de Flutter y cambia por ruta (inglés y tecnología tendrán su propio acento sobre el mismo papel y tinta). El papel cálido baja la fatiga en sesiones largas. Se ofrece claro y oscuro con selector, porque se estudia de día y de noche.

## Tipografía

- **IBM Plex Sans** para interfaz y títulos: voz de manual de ingeniería, legible en tamaños chicos.
- **Literata** para el cuerpo de las lecciones: diseñada para lectura larga en pantalla.
- **IBM Plex Mono** para código: es contenido real de código y combina con Plex Sans.
- Todas instaladas en local con Fontsource, porque el campus debe funcionar sin internet.

## Forma

- Radio 4 px en botones y campos, 8 px en paneles. Nada en forma de píldora salvo la barra de avance.
- Sombra solo en lo que flota sobre la página: el drawer móvil y el buscador.
- Espaciado en escala de 4 px; las secciones del Inicio usan saltos distintos según su peso.

## Íconos

Lucide, por decisión del dueño (lo pide para todos sus sistemas). Cada ícono corresponde a un módulo o una acción concreta; no hay íconos de adorno.

## Movimiento (Motion)

Cada animación tiene un propósito:

- **Trazo del árbol en la Ruta:** se dibuja una vez hasta tu avance real. Muestra cuánto llevas.
- **Volteo de tarjeta en Repaso:** separa la pregunta de la respuesta.
- **Respuesta del quiz:** un cambio corto de color y posición marca si acertaste.
- **Cambio de página:** un fundido corto mantiene la orientación.
- **Números de avance:** cuentan hasta su valor al cambiar, para que notes la diferencia.

Con `prefers-reduced-motion` todo pasa a cambios instantáneos. Nada se repite en bucle.
