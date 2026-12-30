import * as z from 'zod'

import { firstSentence } from './compact.js'
import {
  componentStatuses,
  manifestHostSchema,
  type ManifestFields,
} from './component-catalog.js'

/** The manifests of one component in a package. One may be missing. */
export interface ComponentManifests {
  readonly headless: ManifestFields | undefined
  /** What the themed wrapper adds or changes. */
  readonly themed: ManifestFields | undefined
}

const lines = z.array(z.string()).optional()

/**
 * One component as a consumer types it (compact contract §5). A field without
 * content is absent.
 */
export const componentSummarySchema = z.strictObject({
  name: z.string(),
  summary: z.string(),
  status: z.enum(componentStatuses),
  // Only with detail "compact", for a component with a renderless host.
  renders: z.string().optional(),
  props: lines,
  models: lines,
  events: lines,
  slots: lines,
  accessibility: z.strictObject({
    role: z.string(),
    aria: lines,
    keyboard: lines,
  }),
  setup: z
    .strictObject({ providers: lines, portal: z.string().optional() })
    .optional(),
  exposed: lines,
  examples: lines,
  // Only with detail "styling".
  host: manifestHostSchema.optional(),
  parts: lines,
  states: lines,
  attributes: lines,
  cssProperties: lines,
})

export type ComponentSummary = z.output<typeof componentSummarySchema>

/** What a consumer has to know before putting a class on a renderless root. */
const rendersNothing =
  'No element of its own: class and attributes on it are dropped. Put them on a part.'

type Prop = ManifestFields['props'][number]
type SlotText = Pick<
  ManifestFields['slots'][number],
  'props' | 'bindingType' | 'description'
>
type Hook = ManifestFields['styling']['parts'][number]

/** The entries of both, where a themed one replaces its headless namesake. */
function mergeByName<Entry extends { readonly name: string }>(
  headless: readonly Entry[] = [],
  themed: readonly Entry[] = [],
): Entry[] {
  const merged = new Map(headless.map((entry) => [entry.name, entry]))
  for (const entry of themed) merged.set(entry.name, entry)
  return [...merged.values()]
}

const mergeValues = (
  headless: readonly string[] = [],
  themed: readonly string[] = [],
) => [...new Set([...headless, ...themed])]

/** The accepted values where the manifest lists them, or else the type. */
const acceptedBy = ({ type, values }: Prop) =>
  values
    ?.map((value) => (typeof value === 'string' ? `'${value}'` : String(value)))
    .join(' | ') ?? type

function propLine(prop: Prop): string {
  const optional = prop.required ? '' : '?'
  const fallback =
    prop.default === undefined ? '' : ` = ${JSON.stringify(prop.default)}`
  // A deprecated prop keeps its whole text, which names the replacement.
  const text = prop.deprecated
    ? `Deprecated. ${prop.description}`
    : firstSentence(prop.description)
  return `${prop.name}${optional}: ${acceptedBy(prop)}${fallback} // ${text}`
}

function slotLine(name: string, slot: SlotText, note = ''): string {
  const bindings =
    slot.props.length === 0
      ? (slot.bindingType ?? '')
      : slot.props.map((binding) => `${binding.name}: ${binding.type}`)
  const list = typeof bindings === 'string' ? bindings : bindings.join(', ')
  return `${name}(${list}) // ${note}${firstSentence(slot.description)}`
}

const hookLine = ({ name, description }: Hook) =>
  `${name} // ${firstSentence(description)}`

/** `undefined` for an empty list, so the field is left out of the answer. */
const listed = <Value>(values: Value[]) =>
  values.length === 0 ? undefined : values

/** Drops fields without content. */
function withContent<Fields extends object>(fields: Fields) {
  return Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== undefined),
  ) as { [Key in keyof Fields]: Exclude<Fields[Key], undefined> }
}

function setupOf({ setup }: ManifestFields): ComponentSummary['setup'] {
  if (setup === undefined) return undefined
  const providers = setup.providers.flatMap(({ names, required }) =>
    // Any one of the names fills the role.
    required ? [names.join(' | ')] : [],
  )
  if (providers.length === 0 && setup.portal === 'never') return undefined
  return withContent({
    providers: listed(providers),
    portal: setup.portal === 'never' ? undefined : setup.portal,
  })
}

/**
 * What a consumer types to use a component, or to style it with `styling`
 * (compact contract §4 and §5). A themed component comes with the headless API
 * it forwards, so there is no second manifest to merge.
 */
export function summarizeComponent(
  { headless, themed }: ComponentManifests,
  detail: 'compact' | 'styling',
): ComponentSummary {
  const own = themed ?? headless
  if (own === undefined) throw new Error('A component needs a manifest.')
  const merged = <Entry extends { readonly name: string }>(
    entries: (manifest: ManifestFields) => readonly Entry[] | undefined,
  ) => mergeByName(headless && entries(headless), themed && entries(themed))
  const inherited = headless ?? own

  const styling = {
    host: own.host ?? inherited.host,
    parts: listed(merged(({ styling }) => styling.parts).map(hookLine)),
    states: listed(merged(({ styling }) => styling.states).map(hookLine)),
    attributes: listed(
      merged(({ styling }) => styling.attributes).map((attribute) => {
        const values = attribute.values.map((value) => JSON.stringify(value))
        return hookLine({
          name: `${attribute.name}${values.length === 0 ? '' : `=${values.join(' | ')}`}`,
          description: attribute.description,
        })
      }),
    ),
    cssProperties: listed(
      merged(({ styling }) => styling.cssProperties).map(hookLine),
    ),
  }

  // The themed calendar puts `class` and `style` on a container of its own. Its
  // manifest still says renderless, because other attributes are dropped.
  const takesClass = themed?.name === 'GhostCalendar'
  const rendersElement =
    takesClass || (own.host ?? inherited.host)?.kind !== 'renderless'

  return withContent({
    name: own.name,
    summary: own.summary ?? firstSentence(own.description),
    status: own.status,
    // "styling" already answers with the host itself.
    renders:
      detail === 'compact' && !rendersElement ? rendersNothing : undefined,
    props: listed(merged(({ props }) => props).map(propLine)),
    models: listed(
      mergeValues(
        headless?.models.map(({ prop }) => prop),
        themed?.models.map(({ prop }) => prop),
      ),
    ),
    events: listed(
      merged(({ events }) => events).map(
        ({ name, payloadType, description }) =>
          `${name}: ${payloadType} // ${firstSentence(description)}`,
      ),
    ),
    slots: listed([
      ...merged(({ slots }) => slots).map((slot) =>
        slotLine(
          slot.name,
          slot,
          slot.enabledBy && `Needs its name in ${slot.enabledBy}. `,
        ),
      ),
      ...(own.dynamicSlots ?? inherited.dynamicSlots ?? []).map((slot) =>
        slotLine(slot.pattern, slot, `Name from ${slot.source}. `),
      ),
    ]),
    accessibility: withContent({
      role: own.accessibility.role,
      aria: listed(
        mergeValues(
          headless?.accessibility.requiredAriaAttributes,
          themed?.accessibility.requiredAriaAttributes,
        ),
      ),
      keyboard: listed(
        mergeValues(
          Object.keys(headless?.accessibility.keyboard ?? {}),
          Object.keys(themed?.accessibility.keyboard ?? {}),
        ),
      ),
    }),
    setup: setupOf(own.setup === undefined ? inherited : own),
    exposed: listed(merged(({ exposed }) => exposed).map(({ name }) => name)),
    // Examples of the themed component, when it has its own.
    examples: listed(
      themed && themed.examples.length > 0
        ? themed.examples
        : inherited.examples,
    ),
    ...(detail === 'styling' ? styling : {}),
  })
}
