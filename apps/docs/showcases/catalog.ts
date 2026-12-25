/** A component an example screen uses, linked to its page under `/components/`. */
export interface ExampleComponent {
  /** Public component name, as the component page's title shows it. */
  name: string
  /** Page slug under `/components/`, e.g. `data-table`. */
  slug: string
}

/** One screen of the Tideline demo product, as the examples index lists it. */
export interface ExampleScreen {
  /** Page title, also the card's link text. */
  title: string
  /** Site path of the screen's page. */
  link: string
  /** One-line purpose shown on the index card. */
  purpose: string
  /** Every component the screen renders, in reading order of its source. */
  builtWith: readonly ExampleComponent[]
}

/*
 * The examples index and each screen's page read their "Built with" list from
 * here, so the card and the page cannot drift apart. Add a screen here when
 * its page lands under `docs/examples/`, and add it to the Examples sidebar in
 * `apps/docs/.vitepress/docs-nav.ts`.
 */
export const billingScreen = {
  title: 'Billing & Invoices',
  link: '/examples/billing',
  purpose:
    'Search, filter, sort and settle a workspace’s invoices, with an invoice drawer and refunds.',
  builtWith: [
    { name: 'GhostDataTable', slug: 'data-table' },
    { name: 'GhostSegmentedControl', slug: 'segmented-control' },
    { name: 'GhostSelect', slug: 'select' },
    { name: 'GhostSwitch', slug: 'switch' },
    { name: 'GhostToolbar', slug: 'toolbar' },
    { name: 'GhostCommandPalette', slug: 'command-palette' },
    { name: 'GhostInput', slug: 'input' },
    { name: 'GhostDatePicker', slug: 'date-picker' },
    { name: 'GhostDropdownMenu', slug: 'dropdown-menu' },
    { name: 'GhostPagination', slug: 'pagination' },
    { name: 'GhostBadge', slug: 'badge' },
    { name: 'GhostButton', slug: 'button' },
    { name: 'GhostDrawer', slug: 'drawer' },
    { name: 'GhostDialog', slug: 'dialog' },
    { name: 'GhostAvatar', slug: 'avatar' },
    { name: 'GhostTable', slug: 'table' },
    { name: 'GhostField', slug: 'field' },
    { name: 'GhostTextarea', slug: 'textarea' },
    { name: 'GhostToast', slug: 'toast' },
  ],
} as const satisfies ExampleScreen

/*
 * The same billing screen rebuilt from `@ghostvue/vue` alone and styled by one
 * short stylesheet. It is a second look at `billingScreen`, not another
 * Tideline screen, so the examples index keeps one billing card and the two
 * pages link to each other through `billingLayers`. Its folder may not import
 * `@ghostvue/themes`; `pnpm boundaries` enforces that.
 */
export const billingHeadlessScreen = {
  title: 'Billing & Invoices, headless',
  link: '/examples/billing-headless',
  purpose:
    'The billing screen built only from @ghostvue/vue and styled by one short stylesheet of data-part and data-state selectors.',
  builtWith: billingScreen.builtWith,
} as const satisfies ExampleScreen

/** A screen offered in both layers, as the example toolbar's toggle links them. */
export interface ExampleLayers {
  /** The screen built from `@ghostvue/themes` recipes. */
  themed: ExampleScreen
  /** The same behavior and markup from `@ghostvue/vue`, with consumer CSS. */
  headless: ExampleScreen
}

export const billingLayers = {
  themed: billingScreen,
  headless: billingHeadlessScreen,
} as const satisfies ExampleLayers

export const workspaceSettingsScreen = {
  title: 'Workspace settings',
  link: '/examples/workspace-settings',
  purpose:
    'Edit a workspace’s settings with validation, focus recovery, reset and a simulated save.',
  builtWith: [
    { name: 'GhostForm', slug: 'form' },
    { name: 'GhostField', slug: 'field' },
    { name: 'GhostInput', slug: 'input' },
    { name: 'GhostTextarea', slug: 'textarea' },
    { name: 'GhostFileUpload', slug: 'file-upload' },
    { name: 'GhostCombobox', slug: 'combobox' },
    { name: 'GhostSelect', slug: 'select' },
    { name: 'GhostTagsInput', slug: 'tags-input' },
    { name: 'GhostRadioGroup', slug: 'radio-group' },
    { name: 'GhostNumberInput', slug: 'number-input' },
    { name: 'GhostSwitch', slug: 'switch' },
    { name: 'GhostCheckboxGroup', slug: 'checkbox-group' },
    { name: 'GhostInlineAlert', slug: 'inline-alert' },
    { name: 'GhostButton', slug: 'button' },
    { name: 'GhostDialog', slug: 'dialog' },
    { name: 'GhostToast', slug: 'toast' },
  ],
} as const satisfies ExampleScreen

export const deployConsoleScreen = {
  title: 'Deploy console',
  link: '/examples/deploy-console',
  purpose:
    'Promote, roll back and inspect deployments from the keyboard with a service tree, menus and a command palette.',
  builtWith: [
    { name: 'GhostCommandPalette', slug: 'command-palette' },
    { name: 'GhostKbd', slug: 'kbd' },
    { name: 'GhostMenubar', slug: 'menubar' },
    { name: 'GhostTree', slug: 'tree' },
    { name: 'GhostContextMenu', slug: 'context-menu' },
    { name: 'GhostBadge', slug: 'badge' },
    { name: 'GhostButton', slug: 'button' },
    { name: 'GhostTooltip', slug: 'tooltip' },
    { name: 'GhostProgress', slug: 'progress' },
    { name: 'GhostTabs', slug: 'tabs' },
    { name: 'GhostScrollArea', slug: 'scroll-area' },
    { name: 'GhostToast', slug: 'toast' },
  ],
} as const satisfies ExampleScreen
