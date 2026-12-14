/**
 * Escapes HTML, then turns `code` into <code>. The text comes from our own
 * content files, but escaping keeps it honest before dangerouslySetInnerHTML.
 */
export function inlineCode(s: string, opts: { breaks?: boolean } = {}): string {
  const esc = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = esc.replace(/`([^`]+)`/g, '<code>$1</code>');
  return opts.breaks ? html.replace(/\n/g, '<br>') : html;
}
