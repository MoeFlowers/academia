import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cleanTestError, FlutterRunner, parseJsonReporter, resolveFlutterBin } from '../src/flutter.ts';

const widget = (text: string) => `
import 'package:flutter/material.dart';

class Saludo extends StatelessWidget {
  const Saludo({super.key});
  @override
  Widget build(BuildContext context) => const Directionality(
        textDirection: TextDirection.ltr,
        child: Text('${text}'),
      );
}
`;

const test = `
import 'package:flutter_test/flutter_test.dart';
import 'package:ejercicio/ejercicio.dart';

void main() {
  testWidgets('muestra Hola', (tester) async {
    await tester.pumpWidget(const Saludo());
    print('pintado');
    expect(find.text('Hola'), findsOneWidget);
  });
}
`;

describe('cleanTestError', () => {
  it('keeps only the failure from a framework report', () => {
    const raw = [
      'Test failed. See exception logs above.',
      'The test description was: muestra el saludo',
      '══╡ EXCEPTION CAUGHT BY FLUTTER TEST FRAMEWORK ╞══',
      'The following TestFailure was thrown running a test:',
      'Expected: exactly one matching candidate',
      '  Actual: _TextWidgetFinder:<Found 0 widgets with text "Hola": []>',
      '',
      'When the exception was thrown, this was the stack:',
      '#4      main.<anonymous closure> (file:///C:/x/data/flutter-plantilla/test/ejercicio_test.dart:8:5)',
    ].join('\n');
    expect(cleanTestError(raw)).toBe('Expected: exactly one matching candidate\n  Actual: _TextWidgetFinder:<Found 0 widgets with text "Hola": []>');
  });

  it('cuts the stack trace of a plain exception', () => {
    expect(cleanTestError('Bad state: sin datos\n#0      main (file:///C:/x/lib/ejercicio.dart:3:1)')).toBe('Bad state: sin datos');
  });
});

describe('parseJsonReporter', () => {
  it('collects tests, prints and errors', () => {
    const lines = [
      '{"type":"testStart","test":{"id":3,"name":"muestra Hola"}}',
      '{"type":"print","testID":3,"message":"pintado"}',
      '{"type":"error","testID":3,"error":"Expected: exactly one\\n  Actual: none","stackTrace":"x"}',
      '{"type":"testDone","testID":3,"result":"failure","hidden":false}',
      '{"type":"done","success":false}',
    ].join('\n');
    const r = parseJsonReporter(lines);
    expect(r.tests).toEqual([{ name: 'muestra Hola', result: 'failure', error: 'Expected: exactly one\n  Actual: none' }]);
    expect(r.prints).toEqual(['pintado']);
    expect(r.success).toBe(false);
  });

  it('moves the framework failure report from prints into the test error', () => {
    const banner = [
      '══╡ EXCEPTION CAUGHT BY FLUTTER TEST FRAMEWORK ╞══',
      'The following TestFailure was thrown running a test:',
      'Expected: exactly one matching candidate',
      '',
      'When the exception was thrown, this was the stack:',
      '#4      main.<anonymous closure> (file:///C:/x/test/ejercicio_test.dart:15:5)',
    ].join('\n');
    const lines = [
      '{"type":"testStart","test":{"id":4,"name":"suma uno"}}',
      '{"type":"print","testID":4,"messageType":"print","message":"tocado"}',
      JSON.stringify({ type: 'print', testID: 4, messageType: 'print', message: banner }),
      JSON.stringify({ type: 'error', testID: 4, error: 'Test failed. See exception logs above.\nThe test description was: suma uno' }),
      '{"type":"testDone","testID":4,"result":"failure","hidden":false}',
      '{"type":"done","success":false}',
    ].join('\n');
    const r = parseJsonReporter(lines);
    expect(r.prints).toEqual(['tocado']);
    expect(r.tests[0].error).toBe('Expected: exactly one matching candidate');
  });

  it('ignores hidden loading tests', () => {
    const lines = [
      '{"type":"testStart","test":{"id":1,"name":"loading x"}}',
      '{"type":"testDone","testID":1,"result":"success","hidden":true}',
      '{"type":"done","success":true}',
    ].join('\n');
    expect(parseJsonReporter(lines).tests).toEqual([]);
  });
});

describe('FlutterRunner', () => {
  let dir: string;
  let runner: FlutterRunner;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'academia-flutter-'));
    runner = new FlutterRunner(resolveFlutterBin(), join(dir, 'plantilla'));
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));

  it('passes when the widget satisfies the test', async () => {
    const r = await runner.test(widget('Hola'), test);
    expect(r.status).toBe('ok');
    expect(r.tests).toEqual([{ name: 'muestra Hola', result: 'success' }]);
    expect(r.prints).toContain('pintado');
  }, 180_000);

  it('reports a failing expectation', async () => {
    const r = await runner.test(widget('Chao'), test);
    expect(r.status).toBe('fallo');
    expect(r.tests[0].result).not.toBe('success');
    expect(r.tests[0].error).toMatch(/Hola/);
  }, 120_000);

  it('lets exercises import the course packages', async () => {
    const code = `
import 'package:flutter_bloc/flutter_bloc.dart';
class Contador extends Cubit<int> {
  Contador() : super(0);
  void sumar() => emit(state + 1);
}`;
    const prueba = `
import 'package:bloc_test/bloc_test.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:get_it/get_it.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ejercicio/ejercicio.dart';
void main() {
  blocTest<Contador, int>('suma uno', build: Contador.new, act: (c) => c.sumar(), expect: () => [1]);
  test('paquetes', () {
    expect(GoRoute(path: '/m/:id', redirect: (_, _) => '/').path, '/m/:id');
    expect(NumberFormat.decimalPattern('es').format(1234.5), '1.234,5');
    GetIt.I.registerSingleton<int>(7);
    expect(GetIt.I<int>(), 7);
  });
}`;
    const r = await runner.test(code, prueba);
    expect(r.compileError).toBeUndefined();
    expect(r.tests.filter((t) => t.result !== 'success')).toEqual([]);
    expect(r.status).toBe('ok');
  }, 240_000);

    it('reports compile errors without tests', async () => {
    const r = await runner.test('class Saludo { int x = "no"; }', test);
    expect(r.status).toBe('error');
    expect(r.compileError).toMatch(/String/);
  }, 120_000);
});
