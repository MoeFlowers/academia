import CodeMirror from '@uiw/react-codemirror';
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { dart } from '@codemirror/legacy-modes/mode/clike';
import { EditorView, keymap } from '@codemirror/view';
import { Prec } from '@codemirror/state';
import { tags as t } from '@lezer/highlight';
import { useMemo } from 'react';

const dartLang = StreamLanguage.define(dart);

/** Colors come from the same tokens as the rest of the campus, so both themes just work. */
const theme = EditorView.theme({
  '&': {
    backgroundColor: 'var(--paper-raised)',
    color: 'var(--ink)',
    fontSize: '14px',
  },
  '.cm-content': { fontFamily: 'var(--font-mono)', padding: '12px 0', caretColor: 'var(--accent)' },
  '.cm-gutters': { backgroundColor: 'var(--paper-raised)', color: 'var(--ink-soft)', border: 'none' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--accent) 6%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--ink)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 25%, transparent) !important',
  },
  '.cm-cursor': { borderLeftColor: 'var(--accent)' },
});

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.controlKeyword], color: 'var(--accent)', fontWeight: '500' },
  { tag: [t.string, t.special(t.string)], color: 'var(--ok)' },
  { tag: [t.number, t.bool, t.null], color: 'var(--err)' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--ink-soft)', fontStyle: 'italic' },
  { tag: [t.typeName, t.className], color: 'var(--ink)', fontWeight: '600' },
]);

export function DartEditor({
  value,
  onChange,
  onRun,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  onRun: () => void;
  label: string;
}) {
  const extensions = useMemo(
    () => [
      dartLang,
      theme,
      syntaxHighlighting(highlight),
      // Snippets are short; wrapping beats sideways scrolling on a phone.
      EditorView.lineWrapping,
      Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (onRun(), true) }])),
      EditorView.contentAttributes.of({ 'aria-label': label }),
    ],
    [onRun, label],
  );

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      extensions={extensions}
      theme="none"
      basicSetup={{ foldGutter: false, highlightActiveLineGutter: true, autocompletion: false }}
      indentWithTab={false}
    />
  );
}
