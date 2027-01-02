import { h, type FunctionalComponent } from 'vue'

/**
 * A text with its offsets, such as "UTC-6", in one piece. A browser may end a line
 * after the hyphen, and no stylesheet can tell it not to.
 */
export const OffsetText: FunctionalComponent<{ text: string }> = ({ text }) =>
  text
    .split(/([A-Z]+[-+]\d[\d:]*)/)
    .map((part, at) =>
      at % 2 ? h('span', { style: { whiteSpace: 'nowrap' } }, part) : part,
    )
    .filter(Boolean)
OffsetText.props = ['text']
