# Cómo escribir una lección

Guía para que todas las lecciones tengan la misma forma y el mismo nivel. La lección de referencia es `content/flutter/01-dart-esencial/01-variables-y-tipos.mdx`.

## Archivos

```
content/<ruta>/<NN-modulo>/
  modulo.json          numero, titulo, resumen, icono, temas
  01-<slug>.mdx        lecciones, numeradas
  02-<slug>.mdx
  lab.mdx              laboratorio del módulo (opcional)
```

## Frontmatter de una lección

```yaml
---
titulo: Funciones y closures
resumen: Una frase que dice qué aprendes y para qué te sirve en Flutter.
minutos: 25
tarjetas:
  - id: m1-funcion-flecha      # prefijo m<N>- del módulo, único en todo el repo
    frente: "Pregunta corta, con `código` entre comillas invertidas"
    reverso: "Respuesta corta y exacta."
---
```

Entre 3 y 6 tarjetas por lección. Cada tarjeta pregunta una sola cosa que valga la pena recordar en un mes.

## Estructura del cuerpo

1. Un párrafo de entrada: qué vas a aprender y dónde lo usarás en Flutter.
2. Secciones `##` (y `###` si hace falta). Explicación corta, luego código.
3. De 2 a 4 ejercicios ejecutables repartidos donde se aprende cada idea, no todos al final.
4. Una o dos `<Nota>` donde haya una trampa común o una idea clave.
5. Un `<Quiz>` final de 3 a 5 preguntas.

## Ejercicio ejecutable

````md
```dart ejercicio id="m1l3-flecha" titulo="Función flecha" esperado="12"
void main() {
  // Instrucción clara de qué cambiar
  print(0);
}
```

```dart solucion para="m1l3-flecha"
int doble(int n) => n * 2;

void main() {
  print(doble(6));
}
```
````

Reglas:

- `id` único en todo el repo: `m<modulo>l<leccion>-<slug>`.
- `esperado` es la salida exacta (sin espacios sobrantes al final). Para varias líneas, usa `\n`.
- Toda solución debe imprimir exactamente `esperado`. Lo comprueba `pnpm check:ejercicios`.
- El código inicial debe compilar y correr. Si el ejercicio consiste en arreglar un error de compilación, agrega `arranque="falla"`.
- Solo `dart:core`, `dart:async`, `dart:math`, `dart:convert`, `dart:isolate`, `dart:collection`. Sin paquetes, sin red, sin leer archivos. Cada ejecución tiene 10 segundos.
- Si usas `Future.delayed`, que sean milisegundos, no segundos.

## Ejercicio de Flutter (widgets)

Desde el módulo 4 el código es de Flutter y no corre con `dart run`. Un ejercicio de widgets tiene tres bloques: el código del alumno (` ```flutter ejercicio `), una prueba de widgets oculta (` ```dart prueba `) y la solución (` ```flutter solucion `). El botón Probar copia el código a `lib/ejercicio.dart` de un proyecto Flutter local y ejecuta la prueba con `flutter test`.

````md
```flutter ejercicio id="m4l1-saludo" titulo="Tu primer widget"
import 'package:flutter/material.dart';

// Haz que Saludo muestre el texto "Hola, Flutter".
class Saludo extends StatelessWidget {
  const Saludo({super.key});

  @override
  Widget build(BuildContext context) {
    return const SizedBox();
  }
}
```

```dart prueba para="m4l1-saludo"
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ejercicio/ejercicio.dart';

void main() {
  testWidgets('muestra el saludo', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: Saludo()));
    expect(find.text('Hola, Flutter'), findsOneWidget);
  });
}
```

```flutter solucion para="m4l1-saludo"
import 'package:flutter/material.dart';

class Saludo extends StatelessWidget {
  const Saludo({super.key});

  @override
  Widget build(BuildContext context) {
    return const Text('Hola, Flutter');
  }
}
```
````

Reglas:

- La prueba importa el código con `import 'package:ejercicio/ejercicio.dart';`. El alumno puede verla con "Ver la prueba que se aplica", así que escríbela legible y con nombres de prueba en español que digan qué se espera ("el botón suma uno").
- La solución debe pasar todas las pruebas. El código inicial debe compilar y **no** pasarlas (si ya pasa, no hay ejercicio). Si el ejercicio es arreglar un error de compilación, agrega `arranque="falla"`.
- Paquetes disponibles (instalados sin red desde la caché de pub; la lista está en `EXERCISE_PACKAGES` de `runner/src/flutter.ts`): `flutter`, `flutter_test`, `flutter_localizations`, `go_router`, `intl`, `flutter_bloc`, `bloc`, `bloc_test`, `equatable`, `get_it`, `dio`, `shared_preferences` y `mocktail`. Nada más, sin red real ni imágenes de red. Los paquetes con generación de código (`freezed`, `json_serializable`, `injectable`) y `hydrated_bloc` o `rive` se explican con ejemplos, sin ejercicios ejecutables.
- La prueba puede usar `test()` en vez de `testWidgets()` cuando revisa lógica sin interfaz (un Cubit, un repositorio, un interceptor de dio). Con `dio`, simula el servidor con un interceptor que responde con `handler.resolve(...)`. Con `shared_preferences`, usa `SharedPreferences.setMockInitialValues({})`.
- En las pruebas, el texto usa la fuente Ahem: cada letra es un cuadrado del tamaño de la fuente. Sin tema, son 14 px por letra; dentro de `MaterialApp` (Material 3) el estilo agrega `letterSpacing` y una altura de línea de 20 px, así que "Hola" mide 57 × 20 y no 56 × 14. Mejor no depender del tamaño exacto de un texto: mide cajas con tamaño fijo. La pantalla de prueba mide 800 × 600; compruébalo con `tester.getSize`.
- Busca por `Key` (`find.byKey(const Key('total'))`) cuando el texto no basta, y dile al alumno qué `Key` debe poner.
- Una animación que nunca termina hace fallar `pumpAndSettle`: usa `pump(duración)`.
- `print` dentro de la prueba aparece en el panel de salida; úsalo poco.

### Ejercicios en los que el alumno escribe las pruebas

Desde el módulo 10 el alumno escribe pruebas, no solo código. El patrón (lo explica `10-calidad/01-pruebas-unitarias.mdx`):

- El código del alumno define `void pruebasDelAlumno(<lo que se prueba>)`, que recibe por parámetro la función, la fábrica o el widget bajo prueba.
- La prueba oculta la llama con la versión correcta dentro de `group('con la versión correcta')`, y luego con cada mutante (una versión con un error inyectado) en un `test('tus pruebas detectan: <error>')` que exige que al menos una prueba del alumno falle.
- Para correr las pruebas del alumno aparte, sin que sus fallos cuenten, se copia la herramienta `correrAparte` de esa lección. Usa API interna de `test_api`: si una versión nueva de Flutter la cambia, estos ejercicios dejan de compilar y `pnpm check:ejercicios` lo avisa.

Para comprobar solo una lección: `pnpm check:ejercicios flutter/04-widgets-layout/01`. Cada prueba tarda unos 4 segundos; la primera vez, unos 15 mientras se crea el proyecto.

## Bloques de código de ejemplo

Con ` ```dart ` normal. Si el bloque muestra un error a propósito, dilo en un comentario (`// error de compilación`). Los ejemplos que sí deberían compilar tienen que compilar con el Dart instalado (3.12): pruébalos.

## Nota

```mdx
<Nota tipo="clave">Idea que conviene recordar.</Nota>
<Nota tipo="cuidado">Trampa común y cómo evitarla.</Nota>
<Nota tipo="dato">Cómo se ve esto en un proyecto real.</Nota>
```

Deja una línea en blanco antes y después del bloque.

## Quiz

```mdx
<Quiz preguntas={[
  {
    p: "Pregunta",
    opciones: ["`a`", "`b`", "`c`"],
    correcta: 1,
    explicacion: "Por qué la correcta es correcta, en una o dos frases."
  }
]} />
```

Las cadenas van entre comillas dobles. Si una opción necesita comillas dobles, escápalas con `\"`. El código va entre comillas invertidas. Las opciones incorrectas tienen que ser errores que alguien cometería de verdad.

## Laboratorio (`lab.mdx`)

```yaml
---
titulo: Inventario en consola
resumen: Qué construyes y qué practicas.
comando: dart create -t console labs/inventario
criterios:
  - Un criterio verificable por línea
---
```

El cuerpo explica el objetivo, los pasos sugeridos y las pistas, pero no la solución completa. Se trabaja en el editor del estudiante, dentro de `labs/`, que no se sube a git.

## Estilo

- Español neutro, de tú, frases cortas. El lector es un ingeniero de sistemas que ya programa: no expliques qué es una variable en general, explica cómo funciona en Dart.
- Sin rayas largas (—): usa coma, punto, dos puntos o paréntesis.
- Sin palabras de relleno ("potente", "increíble", "revolucionario", "sin esfuerzo").
- Sin emojis.
- Los identificadores de los ejemplos van en español (`nombre`, `precios`) para que se distingan de las APIs de Dart. Los nombres de las APIs quedan como son.
- Cada afirmación técnica debe ser cierta en Dart 3.12. Si dudas, ejecútalo con `dart`.
- Relaciona cada concepto con dónde aparece en Flutter, sin adelantar temas de módulos posteriores en detalle.

## Antes de dar una lección por terminada

```bash
pnpm check:ejercicios flutter/<NN-modulo>
pnpm --filter campus exec vitest run build/content.test.ts
```

Las dos tienen que pasar.
