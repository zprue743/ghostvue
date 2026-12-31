import { findControl, studioControls, type StudioControl } from './controls'
import type { ThemeColors } from './generate-theme'
import type { MeasuredPair } from './measure-contrast'
import { movedColor } from './moved-color'
import type { PreviewPart } from './preview-part'
import { readSetting, type SettingId, type ThemeSettings } from './settings'

type Mode = MeasuredPair['mode']

/** One place or state in which something is hard to see. */
export interface ContrastCase {
  name: string
  color: string
  background: string
  ratio: number
  apca: number
}

/** Something that is hard to see in one mode, with everywhere it is. */
export interface ContrastProblem {
  id: string
  title: string
  mode: Mode
  needed: number
  /** The hardest one first. */
  cases: readonly ContrastCase[]
  /** What would make it pass. */
  advice: string
  /** The settings that its colors come from. */
  settings: readonly StudioControl[]
  /** Where the preview has it, in the hardest state. */
  preview: PreviewPart | undefined
}

/** A chosen color that `defineTheme` replaced to keep text readable. */
export interface ChangedColor {
  id: SettingId
  label: string
  chosen: string
  /** What the color is for, such as `Buttons`. */
  usedOn: string
  light: string
  dark: string
}

/** The hardest case of one thing in each mode. */
export interface ContrastRow {
  subject: string
  name: string
  light: MeasuredPair
  dark: MeasuredPair
}

export interface ContrastReport {
  problems: readonly ContrastProblem[]
  changed: readonly ChangedColor[]
  /** Everything that was checked. */
  groups: readonly { title: string; rows: readonly ContrastRow[] }[]
  passing: number
  total: number
}

export function passes({ ratio, needed }: MeasuredPair): boolean {
  return ratio >= needed
}

/** Turns what was measured in a theme into what people can act on. */
export function reportContrast(
  pairs: readonly MeasuredPair[],
  settings: ThemeSettings,
  colors: ThemeColors,
): ContrastReport {
  const bySubject = new Map<string, MeasuredPair[]>()
  for (const pair of [...pairs].sort(hardestFirst)) {
    const same = bySubject.get(pair.subject)
    if (same) same.push(pair)
    else bySubject.set(pair.subject, [pair])
  }

  const problems = [...bySubject].flatMap(([subject, own]) =>
    (['light', 'dark'] as const).flatMap((mode) => {
      const failing = own.filter((pair) => pair.mode === mode && !passes(pair))
      return failing[0]
        ? [describeProblem(subject, failing[0], failing, settings)]
        : []
    }),
  )
  const rows = [...bySubject].flatMap(([subject, own]) => {
    const light = own.find(({ mode }) => mode === 'light')
    const dark = own.find(({ mode }) => mode === 'dark')
    return light && dark
      ? [{ subject, name: subjectName(subject), light, dark }]
      : []
  })

  return {
    problems,
    changed: changedColors(settings, colors),
    groups: groups.map(({ title, has }) => ({
      title,
      rows: rows
        .filter(({ subject }) => has.test(subject))
        .sort((left, right) => left.name.localeCompare(right.name, 'en')),
    })),
    passing: pairs.filter(passes).length,
    total: pairs.length,
  }
}

/** By how far each is from what it needs, as the minimum differs. */
function hardestFirst(left: MeasuredPair, right: MeasuredPair): number {
  return left.ratio / left.needed - right.ratio / right.needed
}

function describeProblem(
  subject: string,
  hardest: MeasuredPair,
  failing: readonly MeasuredPair[],
  settings: ThemeSettings,
): ContrastProblem {
  const causes = causesOf(subject, failing, settings)
  return {
    id: `${subject} ${hardest.mode}`,
    title: subjectName(subject),
    mode: hardest.mode,
    needed: hardest.needed,
    cases: casesOf(failing),
    advice: adviceFor(subject, hardest, causes),
    settings: settingsOf(causes),
    preview: previewPart(subject, hardest.part),
  }
}

/**
 * One case for each look. A button looks the same on all surfaces that have the
 * same color, such as the page and the raised ones in most light modes.
 */
function casesOf(failing: readonly MeasuredPair[]): ContrastCase[] {
  const alike = new Map<string, { state: string; pairs: MeasuredPair[] }>()
  for (const pair of failing) {
    const { state } = placeOf(pair.part)
    const look = [state, pair.color, pair.background].join()
    const same = alike.get(look)
    if (same) same.pairs.push(pair)
    else alike.set(look, { state, pairs: [pair] })
  }
  return [...alike.values()].flatMap(({ state, pairs }) => {
    const [first] = pairs
    if (!first) return []
    const { color, background, ratio, apca } = first
    const surfaces = pairs.map(({ part }) => placeOf(part).surface)
    const name = surfaces.every((surface) => surface === undefined)
      ? partName(state)
      : `${partName(state)} (${surfaces
          .map((surface) => partName(surface ?? 'surface.bg'))
          .join(', ')})`
    return [{ name, color, background, ratio, apca }]
  })
}

/** Splits `pressed over elevation.4.bg`. Without a surface, it is on the page. */
function placeOf(part: string): { state: string; surface?: string } {
  const [state = part, surface] = part.split(' over ')
  return surface === undefined ? { state } : { state, surface }
}

function adviceFor(
  subject: string,
  { color, background }: MeasuredPair,
  { colors, backgrounds }: Causes,
): string {
  const lighter = lightness(color) > lightness(background)
  // The label is only light or dark. What a person chooses is the fill.
  if (subject.startsWith('solid.')) {
    return lighter
      ? 'The label is light, so a slightly darker color passes.'
      : 'The label is dark, so a slightly lighter color passes.'
  }
  const [up, down] = lighter ? ['lighter', 'darker'] : ['darker', 'lighter']
  if (colors.length === 0) return `A ${down} background passes.`
  if (backgrounds.length === 0) return `A ${up} color passes.`
  return `A ${up} color or a ${down} background passes.`
}

/** Only good for telling which of two colors is lighter. */
function lightness(hex: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map(
    (start) => Number.parseInt(hex.slice(start, start + 2), 16) ** 2.2,
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/* Names */

const toneNames: Readonly<Record<string, string>> = {
  primary: 'Primary',
  neutral: 'Neutral',
  danger: 'Danger',
}

const names: Readonly<Record<string, string>> = {
  // States of a treatment
  rest: 'At rest',
  'rest and focus': 'At rest',
  hover: 'Hovered',
  selected: 'Selected',
  pressed: 'Pressed',
  // Tokens without a setting
  'menu.danger': 'Danger menu item',
  'action.disabled.fg': 'Disabled button',
  'elevation.0.bg': 'Flat areas',
  'material.glass.fallback.bg': 'Glass without blur',
  'material.grain.bg': 'Grain',
  'material.solid.bg': 'Solid panels',
}

function tokenName(token: string): string {
  const [first, second, third] = token.split('.')
  if (first === 'chart') {
    const shade = `shade ${String(Number(third) + 1)}`
    return token.endsWith('.text')
      ? `Text on heatmap ${shade}`
      : `Heatmap ${shade}`
  }
  const tone = capitalize(second ?? '')
  if (first === 'text') return `${tone} text`
  if (first === 'status') return `${tone} message`
  if (first === 'action') return `${tone} label`
  return token
}

/** What was checked, in the words of the settings where these have some. */
export function subjectName(subject: string): string {
  const [treatment, tone = ''] = subject.split('.')
  const toneName = toneNames[tone] ?? ''
  if (treatment === 'solid') return `${toneName} solid button`
  if (treatment === 'soft') return `${toneName} soft button and badge`
  if (treatment === 'plain') return `${toneName} outline and ghost button`
  return partName(subject)
}

function partName(part: string): string {
  return (
    names[part] ?? findControl(`overrides.${part}`)?.label ?? tokenName(part)
  )
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1)
}

const groups: readonly { title: string; has: RegExp }[] = [
  { title: 'Text', has: /^(?:surface|text)\./ },
  { title: 'Buttons and menus', has: /^(?:solid|soft|plain|menu)\.|disabled/ },
  {
    title: 'Status colors',
    has: /^(?:status|action\.(?:success|warning|info))\./,
  },
  { title: 'Fields and focus', has: /^(?:control|border)\./ },
  { title: 'Charts', has: /^chart\./ },
]

/* What to do about it */

const toneSettings: Readonly<Record<string, SettingId>> = {
  primary: 'primary',
  neutral: 'neutralTint',
  danger: 'status.danger',
  success: 'status.success',
  warning: 'status.warning',
  info: 'status.info',
}

/** The settings whose change makes the difference, by what they color. */
interface Causes {
  colors: readonly SettingId[]
  backgrounds: readonly SettingId[]
}

function causesOf(
  subject: string,
  failing: readonly MeasuredPair[],
  settings: ThemeSettings,
): Causes {
  const [kind = '', tone = ''] = subject.split('.')
  const mode = failing[0]?.mode
  const isSet = (token: string) => token in (settings.overrides ?? {})
  const exact = (tokens: readonly string[]) =>
    [...new Set(tokens)]
      .filter(isSet)
      .flatMap((token) => findControl(`overrides.${token}`)?.id ?? [])

  const composed = ['solid', 'soft', 'plain', 'menu'].includes(kind)
  const behind = composed
    ? kind === 'menu'
      ? ['elevation.3.bg']
      : failing.map(({ part }) => placeOf(part).surface ?? 'surface.bg')
    : failing.map(({ part }) => part)
  const backgrounds =
    kind === 'solid'
      ? []
      : exact(
          // In light mode, raised surfaces have the page color.
          behind.flatMap((token) =>
            mode === 'light' && token.startsWith('elevation.') && !isSet(token)
              ? [token, 'surface.bg']
              : [token],
          ),
        )
  const fill = `action.${tone}.bg`
  const colored: Readonly<Record<string, readonly string[]>> = {
    solid: [fill, `action.${tone}.fg`],
    soft: [fill],
    plain: [fill],
    // Only the seed colors these: `status.danger.fg` has no setting of its own.
    menu: [],
  }
  const colors = exact(colored[kind] ?? [subject])
  // An exact fill takes the place of the one that is made from the seed.
  if (kind === 'solid' && isSet(fill)) return { colors, backgrounds }

  // In dark mode the generator takes only the hue of a seed, and chooses how
  // light the color is. So a seed is no way out where an exact color is.
  if (mode === 'dark' && colors.length + backgrounds.length > 0) {
    return { colors, backgrounds }
  }
  const seed =
    toneSettings[tone] ??
    (colors.length + backgrounds.length === 0 ? 'neutralTint' : undefined)
  return { colors: seed ? [...colors, seed] : colors, backgrounds }
}

/** Exact colors that the person has set come first, and then the seed. */
function settingsOf({ colors, backgrounds }: Causes): StudioControl[] {
  const ids = [...backgrounds, ...colors]
  return ids.flatMap((id) => findControl(id) ?? [])
}

const visualStates: Readonly<Record<string, PreviewPart['state']>> = {
  hover: 'hover',
  selected: 'selected',
  pressed: 'active',
}

function previewPart(subject: string, part: string): PreviewPart | undefined {
  const [kind = '', tone = ''] = subject.split('.')
  switch (kind) {
    case 'solid':
    case 'soft':
    case 'plain': {
      const variant = kind === 'plain' ? 'outline' : kind
      const state = visualStates[placeOf(part).state]
      return {
        specimen: 'Button',
        text: `${variant} ${tone === 'primary' ? 'accent' : tone}`,
        ...(state && { state }),
      }
    }
    case 'menu':
      return { specimen: 'Dropdown menu' }
    case 'control':
      return { specimen: 'Input' }
    case 'chart':
      return { specimen: tone === 'scale' ? 'Heatmap' : 'Line chart' }
    default:
      return undefined
  }
}

function changedColors(
  settings: ThemeSettings,
  colors: ThemeColors,
): ChangedColor[] {
  return studioControls.flatMap((control) => {
    if (control.kind !== 'seed') return []
    const chosen = readSetting(settings, control.id)
    const used = movedColor(control, settings, colors)
    return used && typeof chosen === 'string'
      ? [
          {
            id: control.id,
            label: control.label,
            chosen,
            usedOn: control.exactOn ?? '',
            ...used,
          },
        ]
      : []
  })
}
