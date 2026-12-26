import type { LineChartExposed } from './ghost-line-chart'
import type { GhostScatterChartExposed } from './ghost-scatter-chart'

/** What {@link chartToSvg} and {@link chartToPng} add to the drawing. */
export interface ChartImageOptions {
  /** Drawn above the chart. */
  readonly title?: string
  /** Draws the legend above the chart. @default true */
  readonly legend?: boolean
  /** Any CSS color. Default: the first opaque background behind the chart. */
  readonly background?: string
}

/**
 * The template ref of a line, bar, combo or scatter chart, or its root element.
 * `LineChartExposed` is also the type of a bar or combo chart's ref.
 */
export type ChartImageSource =
  Element | LineChartExposed | GhostScatterChartExposed

// Literals, because a call here would stay in bundles that never export a chart.
const GEOMETRY = [
  'id',
  'd',
  'x',
  'y',
  'x1',
  'x2',
  'y1',
  'y2',
  'width',
  'height',
  'viewBox',
  'transform',
  'patternUnits',
]

/** Computed styles that become attributes, with the value that needs none. */
type Look = Readonly<Record<string, string>>
const GROUP: Look = { opacity: '1' }
const SHAPE: Look = {
  ...GROUP,
  fill: 'rgb(0, 0, 0)',
  'fill-opacity': '1',
  'fill-rule': 'nonzero',
  'paint-order': 'normal',
  stroke: 'none',
  'stroke-dasharray': 'none',
  'stroke-linecap': 'butt',
  'stroke-linejoin': 'miter',
  'stroke-opacity': '1',
  'stroke-width': '1px',
  visibility: 'visible',
}
const FONT = ['font-style', 'font-weight', 'font-size', 'font-family']
const TEXT: Look = {
  ...SHAPE,
  direction: 'ltr',
  'dominant-baseline': 'auto',
  'font-family': '',
  'font-size': '',
  'font-style': 'normal',
  'font-weight': '400',
  'letter-spacing': 'normal',
  'text-anchor': 'start',
}

const TITLE_LINE = 24
const GAP = 8

type Box = Readonly<Record<string, number>>

/** Escapes text for XML, without the characters that XML cannot hold. */
const escapeXml = (text: string): string =>
  text
    .replace(/[\p{Cc}\p{Cs}\uFFFE\uFFFF]/gu, ' ')
    .replace(/[&<>"]/g, (character) => `&#${String(character.charCodeAt(0))};`)

const attribute = (name: string, value: string | number): string =>
  ` ${name}="${escapeXml(String(value))}"`

function styleAttributes(node: Element, initial: Look, own: Look = {}): string {
  const style = getComputedStyle(node)
  return Object.keys(initial)
    .map((name) => {
      const value = own[name] ?? style.getPropertyValue(name)
      return value && value !== initial[name]
        ? // Some browsers put the page's address in front of the pattern's id.
          attribute(name, value.replace(/^url\(.*(#[^")]+)"?\)/, 'url($1)'))
        : ''
    })
    .join('')
}

/** A drawing element with its computed look written into it. */
function draw(node: Element, box: Box = {}): string {
  const tag = node.localName
  const { part, inspected } = (node as SVGElement).dataset
  if (
    part === 'guide' ||
    // A mark that is drawn again on top while it is inspected.
    (tag === 'g' && inspected !== undefined) ||
    // Browsers never display a pattern element itself.
    (tag !== 'pattern' && getComputedStyle(node).display === 'none')
  ) {
    return ''
  }
  const geometry = GEOMETRY.map((name) => {
    const value = box[name] ?? node.getAttribute(name)
    return value === null ? '' : attribute(name, value)
  }).join('')
  if (tag === 'text') {
    return `<text${geometry}${styleAttributes(node, TEXT)}>${escapeXml(node.textContent.trim())}</text>`
  }
  const children = Array.from(node.children, (child) => draw(child)).join('')
  // Only shapes get the inherited styles, so none can reach another shape.
  const look = styleAttributes(node, children ? GROUP : SHAPE)
  return `<${tag}${geometry}${look}${tag === 'svg' ? ' overflow="visible"' : ''}>${children}</${tag}>`
}

/** Text of the page as SVG lines, broken at spaces where it would not fit. */
function drawText(
  node: Element,
  text: string,
  { x = 0, y = 0, width = 0, height = 0 }: Box,
  own: Look = {},
): string[] {
  const style = getComputedStyle(node)
  const context = document.createElement('canvas').getContext('2d')
  if (context) {
    context.font = FONT.map(
      (name) => own[name] ?? style.getPropertyValue(name),
    ).join(' ')
  }
  const lines: string[] = []
  for (const word of text.trim().split(/\s+/)) {
    const line = [...lines.splice(-1), word].join(' ')
    // Two pixels, because the page and the canvas round differently.
    const fits =
      line === word || !context || context.measureText(line).width <= width + 2
    lines.push(...(fits ? [line] : [line.slice(0, -word.length - 1), word]))
  }
  const lineHeight = height ? height / lines.length : TITLE_LINE
  const look =
    attribute('x', style.direction === 'rtl' ? x + width : x) +
    styleAttributes(node, TEXT, {
      fill: style.color,
      stroke: 'none',
      'dominant-baseline': 'central',
      ...own,
    })
  return lines.map(
    (line, i) =>
      `<text${attribute('y', y + (i + 0.5) * lineHeight)}${look}>${escapeXml(line)}</text>`,
  )
}

/** The shown legend items in rows, so a hidden series leaves no hole. */
function drawLegend(
  root: Element,
  width: number,
  zoom: number,
  top: number,
): { readonly svg: string; readonly bottom: number } {
  const rtl = getComputedStyle(root).direction === 'rtl'
  let svg = ''
  let x = 0
  let y = top
  let bottom = top
  for (const item of root.querySelectorAll(
    '[data-part="legend-item"]:not([data-hidden]), [data-part="size-note"]',
  )) {
    const rect = item.getBoundingClientRect()
    const itemWidth = rect.width / zoom
    if (!itemWidth) continue
    if (x && x + itemWidth > width) {
      x = 0
      y = bottom
    }
    const left = rtl ? width - x - itemWidth : x
    const boxOf = (node: Element): Box => {
      const own = node.getBoundingClientRect()
      return {
        x: left + (own.left - rect.left) / zoom,
        y: y + (own.top - rect.top) / zoom,
        width: own.width / zoom,
        height: own.height / zoom,
      }
    }
    const sample = item.querySelector('[data-part="legend-sample"]')
    const label = item.querySelector('span') ?? item
    if (sample) svg += draw(sample, boxOf(sample))
    svg += drawText(label, label.textContent, boxOf(label)).join('')
    x += itemWidth + 2 * GAP
    bottom = Math.max(bottom, y + rect.height / zoom + GAP)
  }
  return { svg, bottom }
}

function backgroundBehind(node: Element): string {
  for (
    let current: Element | null | undefined = node;
    current;
    current =
      current.parentElement ??
      (current.getRootNode() as Partial<ShadowRoot>).host
  ) {
    const { backgroundColor } = getComputedStyle(current)
    // An alpha below 1 is the fourth number of rgba() or comes after a slash.
    const alpha = /(?:^rgba\(.*,|\/)\s*([\d.]+)\s*\)$/.exec(backgroundColor)
    if (backgroundColor && Number(alpha?.[1] ?? 1) >= 1) return backgroundColor
  }
  return 'white'
}

/**
 * Reads the drawing as it looks without a hovered or focused series. Nothing is
 * painted in between, and no transition starts.
 */
function withoutEmphasis<T>(drawing: Element, read: () => T): T {
  const undo = Array.from(
    drawing.querySelectorAll<SVGElement>(
      '[data-dimmed], :not(g)[data-inspected]',
    ),
    (node) => {
      const before = ['data-dimmed', 'data-inspected', 'style'].map((name) => {
        const value = node.getAttribute(name)
        node.removeAttribute(name)
        return () => {
          if (value === null) node.removeAttribute(name)
          else node.setAttribute(name, value)
        }
      })
      node.style.setProperty('transition', 'none', 'important')
      return () => {
        for (const restore of before) {
          restore()
          // Settles the look before the last one gives transitions back.
          getComputedStyle(node).getPropertyValue('opacity')
        }
      }
    },
  )
  try {
    return read()
  } finally {
    for (const restore of undo) restore()
  }
}

function toSvg(
  chart: ChartImageSource,
  { title, legend = true, background }: ChartImageOptions,
  scale: number,
): { readonly svg: string; readonly width: number; readonly height: number } {
  // A template ref is null before the chart is mounted. Vue keeps `$el` on it
  // next to the exposed members.
  const source = chart as Element | { readonly $el?: unknown } | null
  const root = (source && 'nodeType' in source ? source : source?.$el) as
    Element | null | undefined
  const drawing = root?.querySelector<SVGElement>('[data-part="drawing"]')
  const shownWidth = drawing?.getBoundingClientRect().width
  if (!root || !drawing || !shownWidth) {
    throw new Error(
      'Nothing to export: pass a mounted chart that shows a series.',
    )
  }
  const [width = 0, plotHeight = 0] = (drawing.getAttribute('viewBox') ?? '')
    .split(' ')
    .slice(2)
    .map(Number)

  const heading = title
    ? drawText(
        root,
        title,
        { width },
        { 'font-size': '16px', 'font-weight': '600' },
      )
    : []
  let content = heading.join('')
  let top = title ? heading.length * TITLE_LINE + GAP : 0
  if (legend) {
    const { svg, bottom } = drawLegend(root, width, shownWidth / width, top)
    content += svg
    top = bottom
  }
  content += withoutEmphasis(drawing, () =>
    draw(drawing, { x: 0, y: top, width, height: plotHeight }),
  )

  const height = top + plotHeight
  const name =
    title ??
    root.querySelector('[data-part="grid"]')?.getAttribute('aria-label') ??
    ''
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" role="img"${attribute('width', width * scale)}${attribute('height', height * scale)}${attribute('viewBox', `0 0 ${String(width)} ${String(height)}`)}><title>${escapeXml(name)}</title><rect width="100%" height="100%"${attribute('fill', background ?? backgroundBehind(drawing))}/>${content}</svg>`,
    width,
    height,
  }
}

/**
 * The chart as an SVG file: its current size, theme and shown series, with every
 * color and text style written into it, so it needs nothing from the page. Fonts
 * are named, not embedded.
 *
 * @throws When there is nothing to draw: an empty chart, every series hidden,
 * not mounted, or on the server.
 */
export function chartToSvg(
  chart: ChartImageSource,
  options: ChartImageOptions = {},
): string {
  return toSvg(chart, options, 1).svg
}

/**
 * The chart as a PNG image. Rejects where {@link chartToSvg} throws, and when
 * the browser cannot make the image, for example because it is too large.
 */
export async function chartToPng(
  chart: ChartImageSource,
  options: ChartImageOptions & {
    /** Pixels per CSS pixel. @default 2 */
    readonly scale?: number
  } = {},
): Promise<Blob> {
  const { scale = 2 } = options
  const { svg, width, height } = toSvg(chart, options, scale)
  const image = new Image()
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve)
  })
  if (!blob) {
    throw new Error('The image is too large. Use a smaller `scale`.')
  }
  return blob
}
