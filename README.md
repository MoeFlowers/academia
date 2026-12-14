# Academia

Campus de estudio personal que corre en tu máquina. La primera ruta es Dart y Flutter, desde instalar el SDK hasta publicar una app. Los ejercicios se ejecutan con el Dart que tienes instalado.

## Requisitos

- Node 22 y pnpm
- Flutter SDK (trae Dart) en el `PATH`

## Arrancar

```bash
pnpm install
pnpm dev
```

Esto levanta el campus en `http://localhost:5180` y el runner en `http://127.0.0.1:3311`.

## Qué se queda en tu máquina

`data/` (progreso y repaso), `labs/` (tus proyectos Flutter) y `notas/` están en `.gitignore`. El repo solo tiene el campus, el runner y el contenido.

## Estructura

- `campus/`: la web (React, Vite, Tailwind, Motion)
- `runner/`: servidor local que ejecuta Dart y guarda el progreso
- `content/`: lecciones en MDX, una carpeta por ruta y por módulo

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Campus y runner juntos |
| `pnpm test` | Pruebas del campus y del runner |
| `pnpm check:ejercicios` | Ejecuta la solución de cada ejercicio con Dart y la compara con la salida esperada |
| `pnpm build` | Build de producción del campus |

## Escribir lecciones

La guía está en [docs/CONTENIDO.md](docs/CONTENIDO.md). Una lección es un archivo `.mdx` numerado dentro de su módulo; los ejercicios se escriben como bloques ` ```dart ejercicio ` con su solución al lado.

## Licencia

MIT
