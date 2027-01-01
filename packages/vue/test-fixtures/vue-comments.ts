/**
 * Rendered HTML without comments. Vue writes them around slots and fragments,
 * so two arrangements with the same elements have different ones.
 */
export function withoutVueComments(html: string): string {
  return html
    .split('<!--')
    .map((text, index) =>
      index === 0 ? text : text.slice(text.indexOf('-->') + '-->'.length),
    )
    .join('')
}
