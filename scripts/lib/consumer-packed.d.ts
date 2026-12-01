export function consumerDependencyPins(
  root: string,
): Promise<Record<string, string>>

export function declaresThemeLayer(css: string): boolean

export const baseRecipeClasses: string[]

export function themedBuildCssProblems(
  css: string,
  options: { flagship: string },
): string[]

export function optInBuildCssProblems(
  css: string,
  options: { flagship: string; recipes: string[]; absentRecipes: string[] },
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

export interface MountObservation {
  mounted?: boolean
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
  errors?: string[]
}

export function viteAppMountProblems(result: MountObservation): string[]

export function viteOptInMountProblems(result: MountObservation): string[]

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
