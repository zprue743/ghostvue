export function consumerDependencyPins(
  root: string,
): Promise<Record<string, string>>

export function vuePrereleaseOverrides(
  pins: Record<string, string>,
): Record<string, string>

export function declaresThemeLayer(css: string): boolean

export const baseRecipeClasses: string[]

export function themedBuildCssProblems(
  css: string,
  options: { flagship: string },
): string[]

export function componentRecipeCssProblems(css: string): string[]

export function optInBuildCssProblems(
  css: string,
  options: { flagship: string; recipes: string[]; absentRecipes: string[] },
): string[]

export function sharedPaletteBuildCssProblems(
  css: string,
  options: { palettes: string[] },
): string[]

export function studioThemeProblems(
  css: string,
  observation: {
    name: string
    script: boolean
    reopened: Record<string, boolean>
  },
): string[]

export function studioNuxtProblems(
  observation: { html: string; css: string },
  name: string,
): string[]

export function paletteGenerationProblems(
  observation: {
    sharedSheetHash: unknown
    palettes: { name: string; checked: boolean; browserMatches: boolean }[]
    staleRejected: boolean
  },
  names: string[],
): string[]

export function cssTransferSize(stylesheets: string[]): {
  files: number
  minifiedBytes: number
  gzipBytes: number
}

export interface PortalPlacement {
  teleported: boolean
  theme: string | null
  themed: boolean
}

export interface SkillFormAnswer {
  status?: string | null
  invalid?: string | null
  error?: string | null
}

export interface MountObservation {
  mounted?: boolean
  skill?: {
    label?: string | null
    themed?: boolean
    empty?: SkillFormAnswer
    taken?: SkillFormAnswer
    corrected?: SkillFormAnswer
  }
  input?: { tag?: string | null; value?: string | null; label?: string | null }
  button?: { tag?: string; text?: string } | null
  select?: { role?: string | null; value?: string | null; options?: string[] }
  dialog?: {
    open?: string[]
    afterClose?: string[]
    portals?: Record<'content' | 'overlay', PortalPlacement | null>
  }
  drawer?: { open?: string[] }
  toast?: { shown?: boolean }
  checkboxGroup?: {
    tag?: string | null
    legend?: string | null
    initial?: string[] | null
    afterCheck?: string[] | null
    afterReset?: string[] | null
  }
  selectMultiple?: {
    role?: string | null
    initial?: string[] | null
    multiselectable?: string | null
    afterToggle?: string[] | null
    openAfterToggle?: boolean
    pagerSelected?: string | null
  }
  fieldset?: {
    tag?: string | null
    legend?: string | null
    describedBy?: string | null
    streetLabel?: string | null
    initial?: string[] | null
    whenDisabled?: string[] | null
    streetDisabled?: boolean | null
  }
  unitSuffix?: { firstDescription?: string | null; entries?: string[] | null }
  clearableSearch?: {
    clearType?: string | null
    clearLabel?: string | null
    valueAfterClear?: string | null
    focusReturned?: boolean
    clearRemoved?: boolean
    submits?: string
  }
  dataGrid?: {
    role?: string | null
    label?: string | null
    initialRows?: string[][]
    startedOnBuildEstimate?: boolean
    editorLabel?: string | null
    acceptedRows?: string[][]
    focusFollowedRow?: boolean
    editorClosed?: boolean
    rejection?: {
      rows?: string[]
      invalid?: string | null
      description?: string
      focusStayed?: boolean
    }
  }
  multiSort?: {
    order?: string[]
    ariaSort?: Record<string, string | null>
    descriptions?: Record<string, string>
    announcement?: string | null
  }
  listbox?: {
    label?: string | null
    tabStops?: (string | null)[]
    initial?: (string | null)[]
    focused?: string | null
    afterArrows?: (string | null)[]
    afterSpace?: (string | null)[]
    model?: string | null
  }
  stepper?: {
    nav?: string | null
    states?: (string | null)[]
    disabled?: boolean[]
    current?: number
    model?: string | null
    currentAfterBack?: number
  }
  choiceCards?: {
    initial?: string[] | null
    gardenName?: string | null
    gardenDescription?: string | null
    afterClicks?: string[] | null
    gardenState?: string | null
    loftDisabled?: boolean | null
  }
  chat?: {
    stuckAttribute?: string | null
    initialTop?: number | null
    topAfterAppend?: number | null
    followingAfterScrollUp?: string | null
    topWhileReading?: number | null
    followingAfterJump?: string | null
    topAfterJump?: number | null
    messages?: number | null
  }
  codeBlock?: {
    code?: string | null
    copyName?: string | null
    clipboard?: string[]
    copyState?: string | null
    announced?: string | null
  }
  prose?: { className?: string | null }
  sizes?: Record<string, string | null>
  tones?: {
    alertSuccess?: string | null
    alertWarning?: string | null
    progressSuccess?: string | null
    progressWarning?: string | null
    progressValueText?: (string | null)[]
  }
  datePicker?: {
    startError?: string | null
    endError?: string | null
    startInvalid?: string | null
    startDescription?: string[]
    committed?: string | null
    booked?: string | null
    focusAfterSubmit?: boolean
    errorAfterEscape?: string | null
    bookedAfterEscape?: string | null
  }
  queryBuilder?: QueryBuilderObservation
  virtualTable?: VirtualTableObservation
  virtualServer?: VirtualServerObservation
  gantt?: GanttObservation
  board?: BoardObservation
  toggleVertical?: ToggleVerticalObservation
  comboboxField?: ComboboxFieldObservation
  popoverTab?: PopoverTabObservation
  navigationShell?: NavigationShellObservation
  diff?: DiffObservation
  icons?: IconsObservation
  barChart?: BarChartObservation
  linkTriggers?: LinkTriggersObservation
  dropzoneClicks?: DropzoneClicksObservation
  pinInput?: PinInputObservation
  promptComposer?: PromptComposerObservation
  pieChart?: PieChartObservation
  coreQuery?: string | null
  errors?: string[]
}

export interface PinStateObservation {
  cells?: (string | null)[]
  submits?: (string | null)[]
}

export interface PinInputObservation {
  themed?: boolean
  label?: string | null
  partial?: PinStateObservation
  full?: PinStateObservation
}

export interface ComposerButtonsObservation {
  stop?: boolean
}

export interface PromptComposerObservation {
  themed?: boolean
  sent?: (string | null)[]
  draft?: string | null
  busy?: ComposerButtonsObservation
  idle?: ComposerButtonsObservation
}

export interface PieChartObservation {
  slices?: number | null
  table?: string[]
}

export interface VirtualWindowObservation {
  count?: number
  first?: number | null
  last?: number | null
  firstRowIndex?: string | null
  lastRowIndex?: string | null
  offset?: number | null
}

export interface VirtualTableObservation {
  role?: string | null
  tabindex?: string | null
  label?: string | null
  consumerClass?: boolean
  rowCount?: string | null
  top?: VirtualWindowObservation
  bottom?: VirtualWindowObservation
  focusKept?: boolean
  focusedRow?: { index?: string | null; rowIndex?: string | null }
}

export interface VirtualServerObservation {
  atEnd?: VirtualWindowObservation & {
    returned?: string | null
    rowCount?: string | null
  }
  nextPage?: VirtualWindowObservation & { firstId?: string | null }
}

export interface GanttObservation {
  duringDrag?: { state?: string | null; rowFocused?: boolean }
  afterDrag?: (string | null)[]
  editorFound?: boolean
  afterEdit?: (string | null)[]
  escape?: {
    before?: string | null
    after?: string | null
    requests?: (string | null)[]
  }
}

export interface BoardHooksObservation {
  rootDragging?: boolean
  dragging?: (string | null)[]
  dropTarget?: (string | null)[]
  dropEnd?: (string | null)[]
}

export interface BoardObservation {
  touchAction?: string | null
  duringDrag?: BoardHooksObservation
  afterDrop?: {
    requests?: (string | null)[]
    doing?: (string | null)[]
    hooks?: BoardHooksObservation
  }
  escape?: {
    prevented?: boolean
    before?: BoardHooksObservation
    after?: BoardHooksObservation
    requests?: (string | null)[]
    done?: (string | null)[]
  }
}

export interface ToggleVerticalObservation {
  dataOrientation?: string | null
  ariaOrientation?: string | null
  role?: string | null
  focusAfterArrowDown?: string | null
}

export interface FormSubmitObservation {
  submits?: number
  entries?: string[] | null
}

export interface ComboboxFieldObservation {
  nativeRequired?: boolean | null
  ariaRequired?: string | null
  whenEmpty?: FormSubmitObservation
  afterChoosing?: FormSubmitObservation
}

export interface PopoverFocusObservation {
  focused?: string | null
  expanded?: string | null
}

export interface PopoverTabObservation {
  portaled?: boolean
  afterTab?: PopoverFocusObservation
  afterShiftTab?: PopoverFocusObservation
}

export interface ShellStateObservation {
  menuButton?: boolean
  links?: (string | null)[]
  inDialog?: boolean
}

export interface NavigationShellObservation {
  wide?: ShellStateObservation
  narrow?: ShellStateObservation
  opened?: ShellStateObservation
  portal?: {
    teleported?: boolean
    theme?: string | null
    themed?: boolean
  } | null
  afterLink?: ShellStateObservation & { hash?: string }
  wideAgain?: ShellStateObservation
}

export interface DiffObservation {
  themed?: boolean
  label?: string | null
  changes?: string[]
  gaps?: number | null
  action?: string | null
}

export interface IconsObservation {
  path?: {
    themed?: boolean
    tag?: string | null
    paths?: number | null
    strokeWidth?: string | null
    hidden?: string | null
  }
  slot?: { tag?: string | null; role?: string | null; hidden?: string | null }
}

export interface BarChartObservation {
  cells?: (string | null)[]
  tabStops?: number
  bars?: number | null
  focusAfterArrow?: string | null
  activations?: (string | null)[]
  table?: string[]
}

export interface LinkTriggerObservation {
  tag?: string
  href?: string | null
  role?: string | null
  tabindex?: string | null
}

export interface LinkTriggersObservation {
  hoverCard?: LinkTriggerObservation | null
  tooltip?: LinkTriggerObservation | null
}

export interface DropzoneClicksObservation {
  byDefault?: number | null
  dropOnly?: number | null
}

export interface QueryBuilderStep {
  state?: { revision?: number; dirty?: boolean } | null
  results?: { revision?: number; ids?: string[] } | null
  applied?: string | null
}

export interface QueryBuilderObservation {
  nestedRole?: string | null
  nestedNegated?: boolean | null
  stateBeforeApply?: QueryBuilderStep['state']
  built?: QueryBuilderStep
  whileEditing?: QueryBuilderStep
  pending?: QueryBuilderStep & {
    personInvalid?: string | null
    issues?: (string | null)[]
  }
  editors?: QueryBuilderStep
  cleared?: QueryBuilderStep & { rules?: number }
  restored?: QueryBuilderStep & {
    message?: string | null
    rules?: number
    sameIds?: boolean
  }
  retired?: QueryBuilderStep & {
    message?: string | null
    marked?: boolean
    issue?: string | null
    afterApply?: QueryBuilderStep
  }
  repaired?: QueryBuilderStep
}

export function viteAppMountProblems(result: MountObservation): string[]

export function viteOptInMountProblems(result: MountObservation): string[]
export function viteSkillMountProblems(result: MountObservation): string[]

export function nuxtComponentSources(declarations: string): Map<string, string>

export function nuxtImportSources(declarations: string): Map<string, string>

export function nuxtAutoImportProblems(generated: {
  components: Map<string, string>
  imports: Map<string, string>
  componentPackage: string
}): string[]

export function nuxtPageProblems(html: string): string[]

export function eslintConsumerProblems(
  results: {
    filePath: string
    messages: { ruleId: string | null; message: string }[]
  }[],
): string[]

export function coreConsumerProblems(observation: {
  installed: string[]
  entries: string[]
}): string[]

export function registryExportNames(statements: string[]): {
  values: string[]
  types: string[]
}
