import { describe, expect, it } from 'vitest';
import { inlineCode } from './inline-code';

describe('inlineCode', () => {
  it('turns backtick spans into <code>', () => {
    expect(inlineCode('usa `const` siempre')).toBe('usa <code>const</code> siempre');
  });

  it('escapes HTML before adding tags', () => {
    expect(inlineCode('`List<int>` & <b>')).toBe('<code>List&lt;int&gt;</code> &amp; &lt;b&gt;');
  });

  it('keeps newlines unless breaks is set', () => {
    expect(inlineCode('a\nb')).toBe('a\nb');
    expect(inlineCode('a\nb', { breaks: true })).toBe('a<br>b');
  });
});
