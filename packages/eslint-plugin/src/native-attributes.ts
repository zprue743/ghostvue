/** Attributes of every HTML element, and names that Vue handles on all. */
const GLOBAL_ATTRIBUTES =
  'accesskey autocapitalize autocorrect autofocus class contenteditable dir draggable enterkeyhint exportparts hidden id inert inputmode is itemid itemprop itemref itemscope itemtype lang nonce part popover role slot spellcheck style tabindex title translate virtualkeyboardpolicy writingsuggestions xml:lang ' +
  // DOM properties Vue sets directly when bound on an element root.
  'innerhtml innertext textcontent'

const MEDIA_ATTRIBUTES =
  'autoplay controls crossorigin loading loop muted preload src'
const SUBMIT_ATTRIBUTES =
  'formaction formenctype formmethod formnovalidate formtarget popovertarget popovertargetaction'

/**
 * Attributes of one HTML element, next to the global ones. The names follow
 * the attribute index of the HTML Standard. Names it calls obsolete stay where
 * browsers still apply them, such as `width` on a table cell: the rules report
 * mistakes, not old markup.
 *
 * Kept local instead of adding a dependency, because the set changes rarely.
 */
const ELEMENT_ATTRIBUTES: Readonly<Record<string, string>> = {
  a: 'download href hreflang name ping referrerpolicy rel target type',
  area: 'alt coords download href hreflang ping referrerpolicy rel shape target',
  audio: MEDIA_ATTRIBUTES,
  base: 'href target',
  blockquote: 'cite',
  button: `command commandfor disabled form name type value ${SUBMIT_ATTRIBUTES}`,
  canvas: 'height width',
  col: 'span width',
  colgroup: 'span width',
  data: 'value',
  del: 'cite datetime',
  details: 'name open',
  dialog: 'closedby open',
  embed: 'height src type width',
  fieldset: 'disabled form name',
  form: 'accept-charset action autocomplete enctype method name novalidate rel target',
  hr: 'color size width',
  iframe:
    'allow allowfullscreen height loading name referrerpolicy sandbox src srcdoc width',
  img: 'alt crossorigin decoding fetchpriority height ismap loading name referrerpolicy sizes src srcset usemap width',
  input: `accept alpha alt autocomplete checked colorspace dirname disabled form height list max maxlength min minlength multiple name pattern placeholder readonly required size src step switch type value width ${SUBMIT_ATTRIBUTES}`,
  ins: 'cite datetime',
  label: 'for form',
  li: 'type value',
  link: 'as blocking color crossorigin disabled fetchpriority href hreflang imagesizes imagesrcset integrity media referrerpolicy rel sizes target type',
  map: 'name',
  meta: 'charset content http-equiv media name',
  meter: 'high low max min optimum value',
  object: 'data form height name type usemap width',
  ol: 'reversed start type',
  optgroup: 'disabled label',
  option: 'disabled label selected value',
  output: 'for form name',
  pre: 'width',
  progress: 'max value',
  q: 'cite',
  script:
    'async blocking charset crossorigin defer fetchpriority integrity nomodule referrerpolicy src type',
  select: 'autocomplete disabled form multiple name required size',
  slot: 'name',
  source: 'height media sizes src srcset type width',
  style: 'blocking media type',
  table: 'width',
  td: 'abbr colspan headers height rowspan scope width',
  template:
    'shadowrootclonable shadowrootdelegatesfocus shadowrootmode shadowrootserializable',
  textarea:
    'autocomplete cols dirname disabled form maxlength minlength name placeholder readonly required rows wrap',
  th: 'abbr colspan headers height rowspan scope width',
  time: 'datetime',
  track: 'default kind label src srclang',
  ul: 'type',
  video: `height playsinline poster width ${MEDIA_ATTRIBUTES}`,
}

/** HTML elements that have no attributes of their own. */
const PLAIN_ELEMENTS =
  'abbr address article aside b bdi bdo body br caption cite code datalist dd dfn div dl dt em figcaption figure footer h1 h2 h3 h4 h5 h6 head header hgroup html i kbd legend main mark menu nav noscript p picture rp rt ruby s samp search section small span strong sub summary sup tbody tfoot thead title tr u var wbr'

/** Common SVG attributes for components that render an SVG root or icon. */
const SVG_ATTRIBUTES =
  'clip-path clip-rule color cx cy d fill fill-opacity fill-rule focusable height opacity points preserveaspectratio r rx ry stroke stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-opacity stroke-width transform viewbox width x x1 x2 xmlns y y1 y2'

const globalAttributes = new Set(GLOBAL_ATTRIBUTES.split(' '))
const elementAttributes = new Map<string, ReadonlySet<string>>([
  ...PLAIN_ELEMENTS.split(' ').map(
    (element) => [element, new Set<string>()] as const,
  ),
  ...Object.entries(ELEMENT_ATTRIBUTES).map(
    ([element, names]) => [element, new Set(names.split(' '))] as const,
  ),
])

/**
 * Every name above. It decides when the element is not known, because a missed
 * mistake is cheaper than a false error.
 */
const anyElementAttributes = new Set([
  ...SVG_ATTRIBUTES.split(' '),
  ...[...elementAttributes.values()].flatMap((names) => [...names]),
])

/**
 * Names Vue consumes itself or never forwards as a component prop: special
 * attributes and the Vue 2 slot syntax that Vue 3 still parses.
 */
const VUE_RESERVED_ATTRIBUTES = new Set([
  'key',
  'ref',
  'ref_for',
  'ref_key',
  'slot-scope',
])

/** `fooBar` -> `foo-bar`, matching Vue's `hyphenate`. */
export function hyphenate(name: string): string {
  return name.replace(/\B([A-Z])/g, '-$1').toLowerCase()
}

/** `foo-bar` -> `fooBar`, matching Vue's `camelize`. */
export function camelize(name: string): string {
  return name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())
}

/** Whether `isAllowedNonPropAttribute` can tell the names of `element` apart. */
export function isKnownElement(element: string): boolean {
  return elementAttributes.has(element)
}

/**
 * True when `name` is an attribute the rules must never report: ARIA and
 * `data-*` attributes, native attributes in either kebab or camel case, Vue
 * reserved attributes, and listener bindings (`:onClick`, `onclick`), which
 * are events rather than props.
 *
 * `element` is the HTML element that gets the attribute. Without one, or with
 * one the table does not know, a name that any HTML or SVG element has is
 * allowed.
 */
export function isAllowedNonPropAttribute(
  name: string,
  element?: string,
): boolean {
  if (/^(aria|data)-/i.test(name) || /^aria[A-Z]/.test(name)) return true
  if (/^on[A-Z:]/.test(name) || /^on[a-z]+$/.test(name)) return true
  if (VUE_RESERVED_ATTRIBUTES.has(name)) return true
  const own =
    (element === undefined ? undefined : elementAttributes.get(element)) ??
    anyElementAttributes
  return [name.toLowerCase(), hyphenate(name)].some(
    (spelling) => globalAttributes.has(spelling) || own.has(spelling),
  )
}
