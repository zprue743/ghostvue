import {
  computed,
  hasInjectionContext,
  inject,
  provide,
  toValue,
  useAttrs,
  type App,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

import type { GhostAlertDialogMessages } from './ghost-alert-dialog'
import type { GhostAvatarGroupMessages } from './ghost-avatar-group'
import type { BarChartMessages } from './ghost-bar-chart'
import type { BoardMessages } from './ghost-board'
import type { GhostBreadcrumbMessages } from './ghost-breadcrumb'
import type { GhostBulletChartMessages } from './ghost-bullet-chart'
import type { GhostCarouselMessages } from './ghost-carousel'
import type { GhostCitationMessages } from './ghost-citation'
import type { GhostCodeBlockMessages } from './ghost-code-block'
import type { GhostColorPickerMessages } from './ghost-color-picker'
import type { GhostComboChartMessages } from './ghost-combo-chart'
import type { GhostComboboxMessages } from './ghost-combobox'
import type { GhostCopyButtonMessages } from './ghost-copy-button'
import type { GhostDataGridRangesMessages } from './ghost-data-grid'
import type { GhostDataTablePresetMessages } from './ghost-data-table-preset'
import type { GhostDatePickerMessages } from './ghost-date-picker'
import type { GhostDateTimePickerMessages } from './ghost-date-time-picker'
import type { GhostDiffMessages } from './ghost-diff'
import type { GhostEditableMessages } from './ghost-editable'
import type { GhostFileUploadMessages } from './ghost-file-upload'
import type { GhostFloatingActionBarMessages } from './ghost-floating-action-bar'
import type { GhostFormErrorSummaryMessages } from './ghost-form-error-summary'
import type { GanttMessages } from './ghost-gantt'
import type { GhostHeatmapMessages } from './ghost-heatmap'
import type { LineChartMessages } from './ghost-line-chart'
import type { GhostLinkElement } from './ghost-link'
import type { GhostMentionMessages } from './ghost-mention'
import type { GhostNavigationShellMessages } from './ghost-navigation-shell'
import type { GhostNumberInputMessages } from './ghost-number-input'
import type { GhostPaginationMessages } from './ghost-pagination'
import type { GhostPasswordInputMessages } from './ghost-password-input'
import type { GhostPieChartMessages } from './ghost-pie-chart'
import type { GhostPortalTarget } from './ghost-portal'
import type { GhostPromptComposerMessages } from './ghost-prompt-composer'
import type { GhostQueryBuilderMessages } from './ghost-query-builder'
import type { GhostRatingMessages } from './ghost-rating'
import type { GhostReasoningMessages } from './ghost-reasoning'
import type { GhostScatterChartMessages } from './ghost-scatter-chart'
import type { SchedulerMessages } from './ghost-scheduler'
import type { GhostSelectMessages } from './ghost-select'
import type { GhostSliderMessages } from './ghost-slider'
import type { GhostSparklineMessages } from './ghost-sparkline'
import type { GhostStepperMessages } from './ghost-stepper'
import type { GhostTagsInputMessages } from './ghost-tags-input'
import type { GhostTimePickerMessages } from './ghost-time-picker'
import type { GhostToolCallMessages } from './ghost-tool-call'
import type { GhostTourMessages } from './ghost-tour'
import type { GhostTransferMessages } from './ghost-transfer'
import type { GhostTreeSelectMessages } from './ghost-tree-select'

/**
 * Turns the `href` of a {@link GhostLink} into the application's router link: the
 * component to render as `as`, and its props. `undefined` keeps the plain
 * anchor. Called during render, so it must be fast and change no state.
 *
 * GhostVue passes every plain same-tab `href`, including addresses of other
 * sites. The application decides which ones its router owns.
 */
export type GhostLinkResolver = (
  href: string,
) => { as: GhostLinkElement; [prop: string]: unknown } | undefined

/**
 * Built-in strings by component family, as in the `messages` prop of its root.
 * A key is the root's name without `Ghost`. Every member is optional: a member
 * left out keeps the string of the next provider out, then the English default.
 */
export interface GhostConfigMessages {
  alertDialog?: Partial<GhostAlertDialogMessages> | undefined
  avatarGroup?: Partial<GhostAvatarGroupMessages> | undefined
  barChart?: Partial<BarChartMessages> | undefined
  board?: Partial<BoardMessages> | undefined
  breadcrumb?: Partial<GhostBreadcrumbMessages> | undefined
  bulletChart?: Partial<GhostBulletChartMessages> | undefined
  carousel?: Partial<GhostCarouselMessages> | undefined
  citation?: Partial<GhostCitationMessages> | undefined
  codeBlock?: Partial<GhostCodeBlockMessages> | undefined
  colorPicker?: Partial<GhostColorPickerMessages> | undefined
  combobox?: Partial<GhostComboboxMessages> | undefined
  comboChart?: Partial<GhostComboChartMessages> | undefined
  commandPalette?: Partial<GhostComboboxMessages> | undefined
  copyButton?: Partial<GhostCopyButtonMessages> | undefined
  dataGridRanges?: Partial<GhostDataGridRangesMessages> | undefined
  dataTablePreset?: Partial<GhostDataTablePresetMessages> | undefined
  datePicker?: Partial<GhostDatePickerMessages> | undefined
  dateTimePicker?: Partial<GhostDateTimePickerMessages> | undefined
  diff?: Partial<GhostDiffMessages> | undefined
  editable?: Partial<GhostEditableMessages> | undefined
  fileUpload?: Partial<GhostFileUploadMessages> | undefined
  floatingActionBar?: Partial<GhostFloatingActionBarMessages> | undefined
  formErrorSummary?: Partial<GhostFormErrorSummaryMessages> | undefined
  gantt?: Partial<GanttMessages> | undefined
  heatmap?: Partial<GhostHeatmapMessages> | undefined
  lineChart?: Partial<LineChartMessages> | undefined
  mention?: Partial<GhostMentionMessages> | undefined
  navigationShell?: Partial<GhostNavigationShellMessages> | undefined
  numberInput?: Partial<GhostNumberInputMessages> | undefined
  pagination?: Partial<GhostPaginationMessages> | undefined
  passwordInput?: Partial<GhostPasswordInputMessages> | undefined
  pieChart?: Partial<GhostPieChartMessages> | undefined
  promptComposer?: Partial<GhostPromptComposerMessages> | undefined
  queryBuilder?: Partial<GhostQueryBuilderMessages> | undefined
  rating?: Partial<GhostRatingMessages> | undefined
  reasoning?: Partial<GhostReasoningMessages> | undefined
  scatterChart?: Partial<GhostScatterChartMessages> | undefined
  scheduler?: Partial<SchedulerMessages> | undefined
  select?: Partial<GhostSelectMessages> | undefined
  slider?: Partial<GhostSliderMessages> | undefined
  sparkline?: Partial<GhostSparklineMessages> | undefined
  stepper?: Partial<GhostStepperMessages> | undefined
  tagsInput?: Partial<GhostTagsInputMessages> | undefined
  timePicker?: Partial<GhostTimePickerMessages> | undefined
  toolCall?: Partial<GhostToolCallMessages> | undefined
  tour?: Partial<GhostTourMessages> | undefined
  transfer?: Partial<GhostTransferMessages> | undefined
  treeSelect?: Partial<GhostTreeSelectMessages> | undefined
}

/**
 * Defaults a {@link GhostConfigProvider} states for the components below it. A
 * component reads a field only when its own prop is not set, and `undefined`
 * means "not set" here too.
 */
export interface GhostConfigOptions {
  /** BCP 47 tag for formatting and parsing dates and numbers. */
  locale?: string | undefined
  /**
   * Writing direction where computed CSS direction is not available: the server
   * render, the first client render, and a surface that teleports out of its
   * place. It does not replace `dir` on the application's own element.
   */
  dir?: 'ltr' | 'rtl' | undefined
  /**
   * Where overlays teleport: a CSS selector, an element, or `null` to render
   * them inline.
   */
  portalTo?: GhostPortalTarget | undefined
  /** Built-in strings by family. Nested providers merge member by member. */
  messages?: GhostConfigMessages | undefined
  /**
   * Renders plain `GhostLink`s, breadcrumb links, the page links of a
   * pagination and the links in a chart's values table through the application's
   * router. A link with its own `as` keeps it.
   */
  resolveLink?: GhostLinkResolver | undefined
}

/** Props for the {@link GhostConfigProvider} component. */
export type GhostConfigProviderProps = GhostConfigOptions

type ResolvedConfig = Readonly<Ref<Readonly<GhostConfigOptions>>>

const configKey: InjectionKey<ResolvedConfig> = Symbol('ghostConfig')

const noConfig: Readonly<GhostConfigOptions> = {}

/**
 * `own` over `outer`, where an `undefined` member is not set and is left out, so
 * spreading the result over built-in strings keeps them. Returns one of the two
 * unchanged when it alone decides, so a family that a nested provider does not
 * mention keeps its identity and re-renders nothing.
 */
function mergeMembers<T extends object>(
  outer: T | undefined,
  own: T | undefined,
  merge: (outer: unknown, own: unknown) => unknown = (_outer, value) => value,
): T | undefined {
  if (!outer || !own) {
    const only = own ?? outer
    if (!only || !Object.values(only).includes(undefined)) return only
  }
  const merged: Partial<Record<string, unknown>> = {}
  for (const members of [outer, own]) {
    for (const [key, value] of Object.entries<unknown>(members ?? {})) {
      if (value !== undefined) merged[key] = merge(merged[key], value)
    }
  }
  return merged as T
}

function mergeConfig(
  outer: Readonly<GhostConfigOptions>,
  own: Readonly<GhostConfigOptions>,
): GhostConfigOptions {
  return {
    locale: own.locale ?? outer.locale,
    dir: own.dir ?? outer.dir,
    // `null` is a value here: it renders overlays inline.
    portalTo: own.portalTo === undefined ? outer.portalTo : own.portalTo,
    messages: mergeMembers(outer.messages, own.messages, (family, strings) =>
      mergeMembers(family as object | undefined, strings as object),
    ),
    resolveLink: own.resolveLink ?? outer.resolveLink,
  }
}

/**
 * States {@link GhostConfigOptions} for every component below the caller, or for
 * a whole application when `app` is passed. A field left `undefined` keeps the
 * value of the next provider out. Pass a ref or a getter to change it later.
 *
 * @param options - Defaults for the components below.
 * @param app - Application to provide them for, outside a component's `setup`.
 */
export function provideGhostConfig(
  options: MaybeRefOrGetter<GhostConfigOptions>,
  app?: App,
): void {
  if (app) {
    app.provide(
      configKey,
      computed(() => mergeConfig(noConfig, toValue(options))),
    )
    return
  }
  const outer = inject(configKey, undefined)
  provide(
    configKey,
    computed(() => mergeConfig(outer?.value ?? noConfig, toValue(options))),
  )
}

/**
 * Options of the providers around the calling component, already merged. Holds
 * an empty object without a provider.
 */
export function useGhostConfig(): Readonly<Ref<Readonly<GhostConfigOptions>>> {
  return inject(configKey, () => computed(() => noConfig), true)
}

/**
 * One field for a component that adopts it: its own prop, then the nearest
 * provider that sets the field. `undefined` means neither did, and the caller
 * applies its built-in default. Internal.
 *
 * A computed per field, so a change to another field re-renders nothing. The
 * guard is for composables that a test or an effect scope runs without an app.
 */
export function useConfigField<K extends keyof GhostConfigOptions>(
  key: K,
  own?: () => GhostConfigOptions[K],
): ComputedRef<GhostConfigOptions[K]> {
  const config = hasInjectionContext()
    ? inject(configKey, undefined)
    : undefined
  return computed(() => {
    const value = own?.()
    return value === undefined ? config?.value[key] : value
  })
}

/** `locale` for a component whose built-in default is `en-US`. Internal. */
export function useConfigLocale(props: {
  readonly locale?: string | undefined
}): ComputedRef<string> {
  const locale = useConfigField('locale', () => props.locale)
  return computed(() => locale.value ?? 'en-US')
}

/**
 * The strings of one family: the root's own `messages`, then the providers',
 * member by member. `undefined` when neither is set. Internal.
 */
export function useConfigMessages<K extends keyof GhostConfigMessages>(
  family: K,
  own: () => GhostConfigMessages[K],
): ComputedRef<GhostConfigMessages[K]> {
  const messages = useConfigField('messages')
  // Its own computed, so another family's change stops here.
  const provided = computed(() => messages.value?.[family])
  return computed(() => mergeMembers(provided.value, own()))
}

/**
 * The `dir` attribute of a surface that teleports out of its place, where it
 * would otherwise take the direction of `<body>`. Empty when the surface stays
 * inline, no provider sets `dir`, or the consumer passes the attribute. Read it
 * during render. Internal.
 */
export function usePortalDirection(props: {
  readonly portal: boolean
  readonly portalTo?: GhostPortalTarget | undefined
}): () => { dir?: 'ltr' | 'rtl' } {
  const attrs = useAttrs()
  const dir = useConfigField('dir')
  const target = useConfigField('portalTo', () => props.portalTo)
  return () =>
    dir.value !== undefined &&
    attrs['dir'] === undefined &&
    props.portal &&
    target.value !== null
      ? { dir: dir.value }
      : {}
}
