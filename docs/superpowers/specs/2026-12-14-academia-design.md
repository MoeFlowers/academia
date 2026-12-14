# Academia: diseño

Fecha: 2026-12-14. Estado: aprobado.

## Objetivo

Una academia personal que corre en local para dominar Dart y Flutter de punta a punta antes de un proyecto de inicio de 2027. Después se le suman otras rutas (inglés, tecnología) sin rehacer nada.

## Qué es público y qué es local

- **Público (este repo):** el campus, el runner, el contenido de las lecciones y el diseño.
- **Solo local (en `.gitignore`):** `data/` (progreso, repaso, notas del estudiante), `labs/` (proyectos Flutter que el estudiante construye) y `notas/`.

## Arquitectura

```
academia/
  campus/      Vite + React + TypeScript + Tailwind + Motion. La web.
  runner/      Servidor Node en 127.0.0.1: ejecuta Dart y guarda el progreso.
  content/     Rutas de aprendizaje en MDX: content/<ruta>/<NN-modulo>/<NN-leccion>.mdx
  labs/        Proyectos Flutter del estudiante (local).
  data/        progress.json (local).
```

- El campus llama al runner por `/api` (proxy de Vite en desarrollo).
- **Runner:**
  - `POST /api/run`: guarda el código en una carpeta temporal y lo ejecuta con `dart run`. Corta la ejecución a los 10 s (mata el árbol de procesos) y limita la salida a 64 KB.
  - `POST /api/analyze`: corre `dart analyze` sobre el código y devuelve los diagnósticos.
  - `GET` y `PUT /api/progress`: lee y escribe `data/progress.json` con escritura atómica.
  - `GET /api/health`: devuelve la versión de Dart instalada.
- **Seguridad del runner:** escucha solo en 127.0.0.1. Exige `Content-Type: application/json` y un `Origin` local, para que ninguna web externa pueda ejecutar código en la máquina. Limita el cuerpo de cada petición a 100 KB.

## Contenido

Cada módulo tiene lecciones, ejercicios ejecutables (`<Ejercicio>`), un quiz (`<Quiz>`), tarjetas de repaso (frontmatter `tarjetas`) y un laboratorio (`lab.mdx`).

Ruta Flutter, basada en el roadmap previo del estudiante (estado con Cubit):

| # | Módulo |
|---|---|
| 0 | Entorno y herramientas |
| 1 | Dart esencial: tipos, null safety, control de flujo, funciones, colecciones |
| 2 | Dart orientado a objetos y avanzado: clases, mixins, sealed, generics, extensions, errores |
| 3 | Asincronía: Future, async/await, Stream, isolates |
| 4 | Modelo mental de Flutter, widgets y layout |
| 5 | Material 3, temas, navegación con go_router, formularios, i18n |
| 6 | Estado con Cubit (flutter_bloc) |
| 7 | Inyección de dependencias y arquitectura en capas |
| 8 | Datos y red: dio, serialización, repositorios, almacenamiento local |
| 9 | Multiplataforma y animaciones |
| 10 | Calidad: pruebas unitarias, de widget e integración, análisis estático |
| 11 | Rendimiento, CI/CD y distribución |
| 12 | Proyecto final: la academia en Flutter |

Primera entrega: módulos 0 a 3 completos. Del 4 al 12 se ven en la Ruta como "En preparación", sin enlaces muertos.

## Pantallas

- **Inicio:** racha, siguiente lección y avance por módulo.
- **Ruta:** mapa de módulos.
- **Lección:** contenido, editor con Ejecutar y Analizar, quiz y botón de completar.
- **Repaso:** tarjetas con SM-2.
- **Laboratorios:** enunciado, comando de creación y criterios de terminado.
- **Ajustes:** tema claro u oscuro, y exportar o importar el progreso.

Barra lateral izquierda plegable con íconos, drawer en móvil. Colores en `:root` con modo oscuro; la dirección visual vive en `DESIGN.md`.

## Estados y errores

- **Runner apagado:** el campus sigue funcionando en modo lectura. Los ejercicios muestran cómo arrancar el runner y el progreso se guarda en `localStorage` hasta que el runner vuelva, y entonces se sincroniza.
- **Ejecución:** cada ejecución termina en uno de cuatro estados (vacío, ejecutando, salida, error), y el tiempo agotado se muestra aparte.

## Pruebas

- Vitest en el runner (ejecución, tiempo agotado, rechazo de origen, progreso) y en el campus (SM-2, carga de contenido, cálculo de racha).
- Verificación en el navegador a 1440 y 390 px, en claro y oscuro.
