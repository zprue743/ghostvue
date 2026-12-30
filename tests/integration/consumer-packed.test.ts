/** @vitest-environment node */

import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  componentRecipeCssProblems,
  consumerDependencyPins,
  coreConsumerProblems,
  cssTransferSize,
  declaresThemeLayer,
  eslintConsumerProblems,
  nuxtAutoImportProblems,
  nuxtComponentSources,
  nuxtImportSources,
  nuxtPageProblems,
  optInBuildCssProblems,
  paletteGenerationProblems,
  registryExportNames,
  sharedPaletteBuildCssProblems,
  studioNuxtProblems,
  studioThemeProblems,
  themedBuildCssProblems,
  viteAppMountProblems,
  viteOptInMountProblems,
  viteSkillMountProblems,
  vuePrereleaseOverrides,
  type MountObservation,
} from '../../scripts/lib/consumer-packed.js'

// Judgement rules for `pnpm consumer:packed` (GHO-217). The script itself
// packs and installs real tarballs; it runs in `verify:build` and in
// consumer-packed-smoke.test.ts.

const passingMount: MountObservation = {
  mounted: true,
  input: { tag: 'INPUT', value: 'Ada', label: 'Workspace name' },
  select: {
    role: 'combobox',
    value: 'Europe',
    options: ['Europe', 'United States'],
  },
  dialog: {
    open: ['Smoke dialog Mounted from packed tarballs. Close'],
    afterClose: [],
    portals: {
      content: { teleported: true, theme: 'calm', themed: true },
      overlay: { teleported: true, theme: 'calm', themed: true },
    },
  },
  drawer: { open: ['Smoke drawer Also mounted from packed tarballs.'] },
  toast: { shown: true },
  checkboxGroup: {
    tag: 'FIELDSET',
    legend: 'Export columns',
    initial: ['columns=id', 'columns=total'],
    afterCheck: ['columns=id', 'columns=customer', 'columns=total'],
    afterReset: ['columns=id', 'columns=total'],
  },
  selectMultiple: {
    role: 'combobox',
    initial: ['channels=email', 'channels=slack'],
    multiselectable: 'true',
    afterToggle: ['channels=email', 'channels=slack', 'channels=pager'],
    openAfterToggle: true,
    pagerSelected: 'true',
  },
  fieldset: {
    tag: 'FIELDSET',
    legend: 'Billing address',
    describedBy: 'billing-hint',
    streetLabel: 'Street address',
    initial: ['street=14 Oak St', 'city=Madison'],
    whenDisabled: [],
    streetDisabled: true,
  },
  unitSuffix: { firstDescription: 'seconds', entries: ['timeoutSeconds=30'] },
  clearableSearch: {
    clearType: 'button',
    clearLabel: 'Clear search',
    valueAfterClear: '',
    focusReturned: true,
    clearRemoved: true,
    submits: '0',
  },
  dataGrid: {
    role: 'grid',
    label: 'Sprint tasks',
    initialRows: [
      ['Design', '2'],
      ['Build', '3'],
      ['Test', '5'],
    ],
    startedOnBuildEstimate: true,
    editorLabel: 'Estimate, Build',
    acceptedRows: [
      ['Design', '2'],
      ['Test', '5'],
      ['Build', '8'],
    ],
    focusFollowedRow: true,
    editorClosed: true,
    rejection: {
      rows: ['Design', 'Test', 'Build'],
      invalid: 'true',
      description: 'Build estimate not saved: enter 1 to 20 days.',
      focusStayed: true,
    },
  },
  multiSort: {
    order: ['INV-1', 'INV-4', 'INV-5', 'INV-3', 'INV-2'],
    ariaSort: { Status: 'ascending', Amount: null },
    descriptions: {
      Status: 'Sorted ascending, priority 1 of 2',
      Amount: 'Sorted descending, priority 2 of 2',
    },
    announcement: 'Sorted by Status ascending (1), then Amount descending (2).',
  },
  listbox: {
    label: 'Deploy region',
    tabStops: ['US East'],
    initial: ['US East'],
    focused: 'EU Central',
    afterArrows: ['US East'],
    afterSpace: ['EU Central'],
    model: 'eu-central',
  },
  stepper: {
    nav: 'Setup steps',
    states: ['complete', 'current', 'incomplete'],
    disabled: [false, false, true],
    current: 1,
    model: 'account',
    currentAfterBack: 0,
  },
  choiceCards: {
    initial: ['room=ocean', 'extras=breakfast'],
    gardenName: 'Garden room',
    gardenDescription: 'Queen bed, sleeps 2',
    afterClicks: ['room=garden', 'extras=breakfast', 'extras=parking'],
    gardenState: 'checked',
    loftDisabled: true,
  },
  chat: {
    stuckAttribute: 'true',
    initialTop: 50,
    topAfterAppend: 150,
    followingAfterScrollUp: 'false',
    topWhileReading: 0,
    followingAfterJump: 'true',
    topAfterJump: 250,
    messages: 5,
  },
  codeBlock: {
    code: '$ pnpm add @ghostvue/vue @ghostvue/themes\n$ pnpm dev',
    copyName: 'Copy Terminal',
    clipboard: ['pnpm add @ghostvue/vue @ghostvue/themes\npnpm dev'],
    copyState: 'copied',
    announced: 'Copied',
  },
  prose: { className: 'ghost-prose' },
  sizes: {
    'size-segmented': 'sm',
    'size-toggle-group': 'sm',
    'size-tabs-list': 'sm',
    'size-select-trigger': 'sm',
  },
  tones: {
    alertSuccess: 'success',
    alertWarning: 'warning',
    progressSuccess: 'success',
    progressWarning: 'warning',
    progressValueText: ['72%, on track', '40%, behind schedule'],
  },
  datePicker: {
    startError: 'Stays are limited to 14 nights',
    endError: '',
    startInvalid: 'true',
    startDescription: ['Stays are limited to 14 nights', 'YYYY-MM-DD'],
    committed: '2026-11-18 to 2026-11-23',
    booked: '',
    focusAfterSubmit: true,
    errorAfterEscape: '',
    bookedAfterEscape: '2026-11-18 to 2026-11-23',
  },
  queryBuilder: {
    nestedRole: 'group',
    nestedNegated: true,
    stateBeforeApply: { revision: 0, dirty: true },
    built: {
      applied:
        '(status is "open" AND NOT (overdue is true OR estimate greaterThan 4))',
      state: { revision: 1, dirty: false },
      results: { revision: 1, ids: ['GV-1'] },
    },
    whileEditing: {
      applied:
        '(status is "open" AND NOT (overdue is true OR estimate greaterThan 4))',
      state: { revision: 1, dirty: true },
      results: { revision: 1, ids: ['GV-1'] },
    },
    pending: {
      state: { revision: 1, dirty: true },
      results: { revision: 1, ids: ['GV-1'] },
      personInvalid: 'true',
      issues: ['Pick one of: ana, ben, cy.'],
    },
    editors: {
      applied:
        '(status is "open" AND NOT (overdue is true OR estimate greaterThan 4) AND title equals "export drops rows" AND dueDate before "2027-01-01" AND assignee equals "ana")',
      state: { revision: 2, dirty: false },
      results: { revision: 2, ids: ['GV-1'] },
    },
    cleared: {
      rules: 0,
      state: { revision: 3, dirty: false },
      results: { revision: 3, ids: ['GV-1', 'GV-2', 'GV-3', 'GV-4'] },
    },
    restored: {
      message: 'Opened the saved filter.',
      rules: 6,
      applied:
        '(status is "open" AND NOT (overdue is true OR estimate greaterThan 4) AND title equals "export drops rows" AND dueDate before "2027-01-01" AND assignee equals "ana")',
      state: { revision: 4, dirty: false },
      sameIds: true,
      results: { revision: 4, ids: ['GV-1'] },
    },
    retired: {
      message: 'The saved filter needs repair before it applies.',
      marked: true,
      issue:
        'Severity is no longer available. Choose another field or remove this condition.',
      state: { revision: 4, dirty: true },
      results: { revision: 4, ids: ['GV-1'] },
      afterApply: {
        state: { revision: 4, dirty: true },
        results: { revision: 4, ids: ['GV-1'] },
      },
    },
    repaired: {
      applied: '(status is "open")',
      state: { revision: 5, dirty: false },
      results: { revision: 5, ids: ['GV-1', 'GV-2', 'GV-4'] },
    },
  },
  virtualTable: {
    role: 'region',
    tabindex: '0',
    label: 'Invoice ledger',
    consumerClass: true,
    rowCount: '10001',
    top: {
      count: 15,
      first: 0,
      last: 14,
      firstRowIndex: '2',
      lastRowIndex: '16',
      offset: 0,
    },
    bottom: {
      count: 14,
      first: 9986,
      last: 9999,
      firstRowIndex: '9988',
      lastRowIndex: '10001',
      offset: 399640,
    },
    focusKept: true,
    focusedRow: { index: '2', rowIndex: '4' },
  },
  virtualServer: {
    atEnd: {
      returned: 'true',
      rowCount: '5001',
      count: 15,
      first: 4985,
      last: 4999,
      firstRowIndex: '4987',
      lastRowIndex: '5001',
      offset: 199600,
    },
    nextPage: {
      count: 15,
      first: 0,
      last: 14,
      firstRowIndex: '2',
      lastRowIndex: '16',
      offset: 0,
      firstId: 'shp-5001',
    },
  },
  gantt: {
    duringDrag: { state: 'previewing', rowFocused: true },
    afterDrag: ['design: change-finish, 2027-06-01 to 2027-06-06'],
    editorFound: true,
    afterEdit: [
      'design: change-finish, 2027-06-01 to 2027-06-06',
      'design: change-finish, 2027-06-01 to 2027-06-06',
    ],
    escape: {
      before: 'previewing',
      after: null,
      requests: [
        'design: change-finish, 2027-06-01 to 2027-06-06',
        'design: change-finish, 2027-06-01 to 2027-06-06',
      ],
    },
  },
  board: {
    touchAction: 'pan-x pan-y',
    duringDrag: {
      rootDragging: true,
      dragging: ['login'],
      dropTarget: ['doing'],
      dropEnd: ['doing'],
    },
    afterDrop: {
      requests: ['login: todo to doing, end'],
      doing: ['Upgrade Vue', 'Fix login'],
      hooks: { rootDragging: false, dragging: [], dropTarget: [], dropEnd: [] },
    },
    escape: {
      prevented: true,
      before: {
        rootDragging: true,
        dragging: ['docs'],
        dropTarget: ['done'],
        dropEnd: ['done'],
      },
      after: { rootDragging: false, dragging: [], dropTarget: [], dropEnd: [] },
      requests: ['login: todo to doing, end'],
      done: [],
    },
  },
  toggleVertical: {
    dataOrientation: 'vertical',
    ariaOrientation: null,
    role: 'group',
    focusAfterArrowDown: 'Middle',
  },
  comboboxField: {
    nativeRequired: false,
    ariaRequired: 'true',
    whenEmpty: { submits: 0, entries: ['labels='] },
    afterChoosing: { submits: 1, entries: ['labels=bug', 'labels=docs'] },
  },
  popoverTab: {
    portaled: true,
    afterTab: { focused: 'popover-after', expanded: 'true' },
    afterShiftTab: { focused: 'popover-trigger', expanded: 'true' },
  },
  navigationShell: {
    wide: { menuButton: false, links: ['Install', 'Guides'], inDialog: false },
    narrow: { menuButton: true, links: [], inDialog: false },
    opened: { menuButton: true, links: ['Install', 'Guides'], inDialog: true },
    portal: { teleported: true, theme: 'calm', themed: true },
    afterLink: {
      menuButton: true,
      links: [],
      inDialog: false,
      hash: '#guides',
    },
    wideAgain: {
      menuButton: false,
      links: ['Install', 'Guides'],
      inDialog: false,
    },
  },
  diff: {
    themed: true,
    label: 'Changes in deploy.yaml',
    changes: [
      'removed|8||tls: off',
      'added||8|tls: on',
      'added||9|health: /ready',
    ],
    gaps: 1,
    action: 'Accept',
  },
  icons: {
    path: {
      themed: true,
      tag: 'svg',
      paths: 2,
      strokeWidth: '1.5',
      hidden: 'true',
    },
    slot: { tag: 'SPAN', role: 'img', hidden: null },
  },
  barChart: {
    cells: [
      'Open, Scan 1: 9, total 12',
      'Open, Scan 2: 4, total 4, incomplete',
      'Fixed, Scan 1: 3, total 12',
      'Fixed, Scan 2: No data, total 4, incomplete',
    ],
    tabStops: 1,
    bars: 3,
    focusAfterArrow: 'Open, Scan 2: 4, total 4, incomplete',
    activations: ['open scan-1: 9'],
    table: [
      'Scan|Open|Fixed|Total',
      'Scan 1|9, Open, Scan 1|3, Fixed, Scan 1|12',
      'Scan 2|4, Open, Scan 2|No data|4, incomplete',
    ],
  },
  linkTriggers: {
    hoverCard: { tag: 'A', href: '#ada', role: null, tabindex: null },
    tooltip: { tag: 'A', href: '#release', role: null, tabindex: null },
  },
  dropzoneClicks: { byDefault: 1, dropOnly: 0 },
  pinInput: {
    themed: true,
    label: 'Sign-in code',
    partial: { cells: ['1', '2', '3', '', '', ''], submits: [] },
    full: { cells: ['1', '2', '3', '4', '5', '6'], submits: ['123456'] },
  },
  promptComposer: {
    themed: true,
    sent: ['When is low tide?'],
    draft: '',
    busy: { stop: true },
    idle: { stop: false },
  },
  pieChart: {
    slices: 3,
    table: [
      'Part|Value|Share',
      'Rent|1,200|60%',
      'Food|540|27%',
      'Fun|260|13%',
      'Total|2,000|',
    ],
  },
  coreQuery: 'valid, needs-repair: Fix login, Fix logout',
  errors: [],
}

describe('consumerDependencyPins', () => {
  it('reads exact third-party versions from the workspace manifests', async () => {
    const pins = await consumerDependencyPins(process.cwd())
    expect(Object.keys(pins).sort()).toEqual([
      '@vitejs/plugin-vue',
      'eslint',
      'jsdom',
      'nuxt',
      'vite',
      'vue',
      'vue-eslint-parser',
    ])
    for (const version of Object.values(pins)) {
      // The Vue candidate workflow pins a prerelease.
      expect(version).toMatch(/^\d+\.\d+\.\d+(?:-[\w.]+)?$/)
    }
  })

  it('overrides peer ranges only for a Vue prerelease', () => {
    expect(vuePrereleaseOverrides({ vue: '3.6.0-rc.21' })).toEqual({
      vue: '3.6.0-rc.21',
    })
    expect(vuePrereleaseOverrides({ vue: '3.6.0' })).toEqual({})
  })
})

describe('declaresThemeLayer', () => {
  it('finds a ghostvue-theme layer block in minified or formatted CSS', () => {
    expect(declaresThemeLayer('@layer ghostvue-theme{.ghost-button{}}')).toBe(
      true,
    )
    expect(declaresThemeLayer('@layer ghostvue-theme {\n  .x {}\n}')).toBe(true)
    expect(declaresThemeLayer('@layer ghostvue-theme.default{.x{}}')).toBe(true)
    // An order statement names the layer but carries no styles.
    expect(declaresThemeLayer('@layer reset, ghostvue-theme;')).toBe(false)
    expect(declaresThemeLayer('@layer ghostvue-themes{}')).toBe(false)
    expect(declaresThemeLayer('.ghost-button{color:red}')).toBe(false)
  })
})

describe('themedBuildCssProblems', () => {
  // Minified the way Vite emits it: quotes dropped from attribute values.
  const base =
    '@layer ghostvue-theme{:where(.ghost-theme .ghost-button){}.ghost-field{}:where(.ghost-theme .ghost-input){}.ghost-toast{}}'
  const calmHost = '@layer ghostvue-theme{[data-ghost-theme=calm]{--x:1}}'

  it('accepts base recipes plus the flagship token host', () => {
    expect(
      themedBuildCssProblems(base + calmHost, { flagship: 'calm' }),
    ).toEqual([])
    expect(
      themedBuildCssProblems(base + "[data-ghost-theme='calm']{}", {
        flagship: 'calm',
      }),
    ).toEqual([])
  })

  it('reports a dropped base stylesheet even when the flagship opens the layer', () => {
    // Regression for #346: Vite tree-shook the `@ghostvue/themes` entry's
    // `import './default.css'`, leaving only the explicitly imported flagship.
    const problems = themedBuildCssProblems(calmHost, { flagship: 'calm' })
    expect(problems).toHaveLength(4)
    expect(problems.join('\n')).toContain('`.ghost-button` recipe')
  })

  it('does not count prefixed class names or a missing flagship', () => {
    expect(
      themedBuildCssProblems(
        '@layer ghostvue-theme{.ghost-button-group{}.ghost-field{}.ghost-input{}.ghost-toast{}}',
        { flagship: 'calm' },
      ),
    ).toEqual([
      'no `.ghost-button` recipe; the base stylesheet imported by `@ghostvue/themes` was dropped',
      'no `[data-ghost-theme=calm]` token host',
    ])
    expect(
      themedBuildCssProblems(
        '.ghost-button{}.ghost-field{}.ghost-input{}.ghost-toast{}[data-ghost-theme=calm]{}',
        {
          flagship: 'calm',
        },
      ),
    ).toEqual(['no `@layer ghostvue-theme` block'])
  })
})

describe('componentRecipeCssProblems', () => {
  // Minified the way Vite emits it, with and without the `[data-themed]`
  // guard on the compound selector.
  const complete = [
    '.ghost-inline-alert[data-themed][data-tone=success]{}',
    '.ghost-inline-alert[data-tone=warning]{}',
    '.ghost-progress[data-tone=success]{}',
    ".ghost-progress[data-tone='warning']{}",
    '.ghost-segmented-control[data-size=sm]{}',
    '.ghost-toggle-group[data-size=sm]{}',
    '.ghost-tabs-list[data-size=sm]{}',
    '.ghost-select-trigger[data-themed][data-size=sm]{}',
    '.ghost-toggle-group[data-orientation=vertical]{}',
    ".ghost-segmented-control[data-themed][data-orientation='vertical']{}",
    '.ghost-navigation-shell-panel[data-themed][data-shell-layout=wide]{}',
    ':where(.ghost-prose)>p{}',
    ':where(.ghost-theme .ghost-diff){}',
    ':where(.ghost-theme .ghost-icon){}',
  ].join('')

  it('accepts tone, size, and prose rules', () => {
    expect(componentRecipeCssProblems(complete)).toEqual([])
  })

  it('reports a vertical layout keyed on aria-orientation instead of data-orientation', () => {
    expect(
      componentRecipeCssProblems(
        complete.replace(
          '.ghost-toggle-group[data-orientation=vertical]',
          '.ghost-toggle-group[aria-orientation=vertical]',
        ),
      ),
    ).toEqual([
      'no `.ghost-toggle-group[data-orientation=vertical]` recipe rule',
    ])
  })

  it('reports a tone or size without a rule and dropped prose styles', () => {
    expect(
      componentRecipeCssProblems(
        complete
          .replace('.ghost-progress[data-tone=success]{}', '')
          .replace(
            '.ghost-tabs-list[data-size=sm]',
            '.ghost-tabs-list-x[data-size=sm]',
          )
          .replace(':where(.ghost-prose)>p{}', '.ghost-prose-x{}'),
      ),
    ).toEqual([
      'no `.ghost-progress[data-tone=success]` recipe rule',
      'no `.ghost-tabs-list[data-size=sm]` recipe rule',
      'no `.ghost-prose` rule; the prose styles were dropped',
    ])
  })

  it('reports dropped diff and navigation shell recipes', () => {
    expect(
      componentRecipeCssProblems(
        complete
          .replace('.ghost-navigation-shell-panel', '.ghost-shell-x')
          .replace('.ghost-diff', '.ghost-diff-x'),
      ),
    ).toEqual([
      'no `.ghost-navigation-shell-panel[data-shell-layout=wide]` recipe rule',
      'no `.ghost-diff` rule; the diff recipe was dropped',
    ])
  })
})

describe('viteAppMountProblems', () => {
  it('accepts a fully working mount', () => {
    expect(viteAppMountProblems(passingMount)).toEqual([])
  })

  it('reports each component that did not behave', () => {
    const problems = viteAppMountProblems({
      ...passingMount,
      input: { tag: 'INPUT', value: '', label: null },
      select: { role: 'button', value: 'Europe', options: [] },
      dialog: { open: [], afterClose: [] },
      drawer: { open: [] },
      toast: { shown: false },
      errors: ['TypeError: boom'],
    })
    expect(problems).toEqual([
      'GhostInput v-model rendered "", expected "Ada"',
      'GhostFieldLabel is not associated with the GhostInput control',
      'GhostSelectTrigger role is "button", expected "combobox"',
      'opening GhostSelect did not list both options',
      'GhostDialogTrigger did not open a role="dialog" with its title',
      'GhostDrawerTrigger did not open a role="dialog" with its title',
      'useGhostToast().toast() showed nothing',
      'runtime errors: TypeError: boom',
    ])
  })

  it('reports 0.2.0 form additions that stop submitting, resetting, or casting multiple', () => {
    expect(
      viteAppMountProblems({
        ...passingMount,
        checkboxGroup: {
          ...passingMount.checkboxGroup,
          afterReset: ['columns=id', 'columns=customer', 'columns=total'],
        },
        // What a packed build that drops the Boolean cast of a bare
        // `multiple` attribute observes: one scalar input, no multiselect.
        selectMultiple: {
          role: 'combobox',
          initial: ['channels='],
          multiselectable: null,
          afterToggle: ['channels=pager'],
          openAfterToggle: false,
          pagerSelected: 'true',
        },
        fieldset: { ...passingMount.fieldset, whenDisabled: ['city=Madison'] },
        unitSuffix: {
          firstDescription: null,
          entries: ['timeoutSeconds=30', 'unit=seconds'],
        },
        clearableSearch: { ...passingMount.clearableSearch, submits: '1' },
      }),
    ).toEqual([
      'form reset left GhostCheckboxGroup submitting ["columns=id","columns=customer","columns=total"]',
      'GhostSelect with bare multiple submitted ["channels="], expected one entry per default value',
      'GhostSelect with bare multiple did not open an aria-multiselectable listbox',
      'selecting another option in a multiple GhostSelect submitted ["channels=pager"]',
      'multiple GhostSelect closed its listbox after one selection',
      'disabling the native fieldset did not disable and omit its GhostInput controls',
      "the input group unit is not the input's first description (got null)",
      'the unit-suffix input group submitted ["timeoutSeconds=30","unit=seconds"], expected only timeoutSeconds=30',
      'Clear search submitted its form',
    ])
  })

  it('reports a data grid that loses focus on reorder and a multi-sort that drops its rank', () => {
    expect(
      viteAppMountProblems({
        ...passingMount,
        // What a packed grid that tracks focus by row index observes: the
        // parent re-sorts Build last, but focus stays on the second row.
        dataGrid: { ...passingMount.dataGrid, focusFollowedRow: false },
        // A packed table that honors only the primary sort entry.
        multiSort: {
          ...passingMount.multiSort,
          order: ['INV-1', 'INV-4', 'INV-3', 'INV-5', 'INV-2'],
          descriptions: { Status: '', Amount: '' },
        },
      }),
    ).toEqual([
      "focus did not follow Build's Estimate cell to its re-sorted row",
      'DataTable multi-sort by Status ascending then Amount descending ordered ["INV-1","INV-4","INV-3","INV-5","INV-2"]',
      'multi-sort buttons are described as {"Status":"","Amount":""}',
    ])
  })

  it('reports 0.4.0 components that select, follow, copy, or validate wrongly', () => {
    expect(
      viteAppMountProblems({
        ...passingMount,
        // A listbox where focus also selects, as a plain selection-follows-
        // focus build would.
        listbox: {
          ...passingMount.listbox,
          afterArrows: ['EU Central'],
        },
        // A log that stopped following once content grew.
        chat: { ...passingMount.chat, topAfterAppend: 50 },
        // Copy that wrote the visible prompts instead of copyText.
        codeBlock: {
          ...passingMount.codeBlock,
          clipboard: ['$ pnpm add @ghostvue/vue @ghostvue/themes\n$ pnpm dev'],
        },
        sizes: { ...passingMount.sizes, 'size-tabs-list': null },
        // A picker error that never reached the form: the schema-valid
        // committed stay was submitted.
        datePicker: {
          ...passingMount.datePicker,
          booked: '2026-11-18 to 2026-11-23',
        },
      }),
    ).toEqual([
      'two Down Arrows should focus EU Central without selecting it (focused "EU Central", selected ["EU Central"])',
      'the chat log did not follow a new message while stuck (scrollTop 50, expected 150)',
      'GhostCodeBlock Copy wrote ["$ pnpm add @ghostvue/vue @ghostvue/themes\\n$ pnpm dev"], expected copyText without prompts',
      'size="sm" rendered data-size=null on size-tabs-list',
      'GhostForm submitted, or did not focus the invalid input, despite the picker error (committed "2026-11-18 to 2026-11-23", booked "2026-11-18 to 2026-11-23")',
    ])
  })

  it('reports a query builder that commits strings, leaks the draft, or applies a retired field', () => {
    const qb = passingMount.queryBuilder
    const built = qb?.built?.applied ?? ''
    expect(
      viteAppMountProblems({
        ...passingMount,
        queryBuilder: {
          ...qb,
          // A number editor that commits the typed text instead of a number.
          built: {
            ...qb?.built,
            applied: built.replace('greaterThan 4', 'greaterThan "4"'),
          },
          // A draft edit that reached the applied filter without an Apply.
          whileEditing: {
            ...qb?.whileEditing,
            applied: built.replace(
              ')',
              ' AND title equals "export drops rows")',
            ),
          },
          // A restored filter with a retired field that applied anyway.
          retired: {
            ...qb?.retired,
            state: { revision: 5, dirty: false },
            results: { revision: 5, ids: ['GV-1', 'GV-2', 'GV-4'] },
          },
        },
      }),
    ).toEqual([
      expect.stringContaining(
        'with the choice, yes/no and number editors applied',
      ),
      expect.stringContaining(
        'editing the draft changed the applied filter or its results',
      ),
      expect.stringContaining(
        'a saved filter with a retired field was applied or not marked for repair',
      ),
    ])
  })

  it('reports a virtualized table that mounts every row, loses focus, or keeps a server page offset', () => {
    const local = passingMount.virtualTable
    const server = passingMount.virtualServer
    expect(
      viteAppMountProblems({
        ...passingMount,
        virtualTable: {
          ...local,
          // No windowing: every row mounted at the end of the list.
          bottom: { ...local?.bottom, count: 10_000, first: 0 },
          // The focused row unmounted when it scrolled out of the window.
          focusKept: false,
          focusedRow: { index: null, rowIndex: null },
        },
        virtualServer: {
          ...server,
          // The next page kept the previous page's scroll offset.
          nextPage: {
            ...server?.nextPage,
            first: 4985,
            firstRowIndex: '4987',
            offset: 199600,
          },
        },
      }),
    ).toEqual([
      expect.stringContaining(
        'scrolling the virtualized list to the end did not mount a bounded window',
      ),
      expect.stringContaining("focus left the row's button"),
      expect.stringContaining(
        'loading the next server page did not start at its first row',
      ),
    ])
  })

  it('reports a Gantt drag that proposes other dates than Edit dates or survives Escape', () => {
    const gantt = passingMount.gantt
    const moved = 'design: change-finish, 2027-06-01 to 2027-06-08'
    expect(
      viteAppMountProblems({
        ...passingMount,
        gantt: {
          ...gantt,
          // A drag that also counted an auto-scroll the pointer never made.
          afterDrag: [moved],
          afterEdit: [moved, 'design: change-finish, 2027-06-01 to 2027-06-06'],
          // Escape kept the preview, and the release then proposed a move.
          escape: {
            before: 'previewing',
            after: 'previewing',
            requests: [
              moved,
              'design: change-finish, 2027-06-01 to 2027-06-06',
              'design: move, 2027-06-03 to 2027-06-05',
            ],
          },
        },
      }),
    ).toEqual([
      expect.stringContaining("dragging Design's finish edge three days"),
      expect.stringContaining('Edit dates with Finish 2027-06-06'),
      expect.stringContaining('Escape did not cancel a drag'),
    ])
  })

  it('reports a board that needs pointer-drag, proposes another drop, or survives Escape', () => {
    const idle = {
      rootDragging: false,
      dragging: [],
      dropTarget: [],
      dropEnd: [],
    }
    const dragging = {
      rootDragging: true,
      dragging: ['docs'],
      dropTarget: ['done'],
      dropEnd: ['done'],
    }
    expect(
      viteAppMountProblems({
        ...passingMount,
        board: {
          // The 0.6.0 opt-in default: no drag styles without `pointer-drag`,
          // so no drag ever starts and nothing is proposed.
          touchAction: null,
          duringDrag: idle,
          afterDrop: { requests: [], doing: ['Upgrade Vue'], hooks: idle },
          // Escape left the drag running, and the release proposed a move.
          escape: {
            prevented: false,
            before: dragging,
            after: dragging,
            requests: ['login: todo to doing, end', 'docs: todo to done, end'],
            done: ['Update docs'],
          },
        },
      }),
    ).toEqual([
      expect.stringContaining('did not enable dragging by default'),
      expect.stringContaining('did not mark the card and the drop target'),
      expect.stringContaining('dropping Fix login at the end of In progress'),
      expect.stringContaining('Escape did not cancel a board drag'),
    ])
  })

  it('reports aria-orientation on a group, a combobox that blocks submit, and a popover Tab that leaves', () => {
    expect(
      viteAppMountProblems({
        ...passingMount,
        // 0.6.0 rendered aria-orientation, which ARIA disallows on a group.
        toggleVertical: {
          dataOrientation: null,
          ariaOrientation: 'vertical',
          role: 'group',
          focusAfterArrowDown: 'Top',
        },
        // Native `required` on the visible input blocks every submit, even
        // with labels chosen.
        comboboxField: {
          nativeRequired: true,
          ariaRequired: 'true',
          whenEmpty: { submits: 0, entries: ['labels='] },
          afterChoosing: {
            submits: 0,
            entries: ['labels=bug', 'labels=docs'],
          },
        },
        // Portaled content: Tab continued from the end of the page, and
        // Shift+Tab stayed inside the content.
        popoverTab: {
          portaled: true,
          afterTab: { focused: null, expanded: 'true' },
          afterShiftTab: { focused: 'popover-last', expanded: 'true' },
        },
      }),
    ).toEqual([
      expect.stringContaining(
        'data-orientation="vertical" and no aria-orientation',
      ),
      expect.stringContaining('ArrowDown in a vertical GhostToggleGroup'),
      expect.stringContaining('keep aria-required without native required'),
      expect.stringContaining('did not submit both chosen labels'),
      expect.stringContaining(
        'Tab from the last stop of a portaled GhostPopover',
      ),
      expect.stringContaining('Shift+Tab from the first stop'),
    ])
  })

  it('reports an empty required combobox that submits', () => {
    expect(
      viteAppMountProblems({
        ...passingMount,
        comboboxField: {
          nativeRequired: false,
          ariaRequired: 'true',
          whenEmpty: { submits: 1, entries: ['labels='] },
          afterChoosing: { submits: 2, entries: ['labels=bug', 'labels=docs'] },
        },
      }),
    ).toEqual([
      expect.stringContaining(
        'an empty required multiple GhostCombobox submitted',
      ),
      expect.stringContaining('did not submit both chosen labels'),
    ])
  })

  it('reports a shell without a drawer that keeps it open, and an unthemed drawer', () => {
    const rail = {
      menuButton: false,
      links: ['Install', 'Guides'],
      inDialog: false,
    }
    expect(
      viteAppMountProblems({
        ...passingMount,
        // The layout never followed the window, so no drawer ever opened.
        navigationShell: {
          wide: rail,
          narrow: rail,
          opened: rail,
          portal: null,
          afterLink: { ...rail, hash: '#guides' },
          wideAgain: rail,
        },
      }),
    ).toEqual([
      expect.stringContaining('did not open the same links in a drawer'),
      expect.stringContaining('drawer is not a themed part'),
      expect.stringContaining('did not navigate and close it'),
    ])
    expect(
      viteAppMountProblems({
        ...passingMount,
        navigationShell: {
          ...passingMount.navigationShell,
          // Widening the window left the drawer's menu button behind.
          wideAgain: { menuButton: true, links: [], inDialog: false },
        },
      }),
    ).toEqual([expect.stringContaining('did not show its links as a rail')])
  })

  it('reports a diff that hides its changes or loses its theme', () => {
    expect(
      viteAppMountProblems({
        ...passingMount,
        diff: {
          themed: false,
          label: null,
          changes: ['removed|8||tls: off'],
          gaps: 0,
          action: null,
        },
      }),
    ).toEqual([
      expect.stringContaining('themed, named table with its action'),
      expect.stringContaining('did not mark the changed lines'),
    ])
  })

  it('reports an icon that loses its artwork or hides its name', () => {
    expect(
      viteAppMountProblems({
        ...passingMount,
        icons: {
          path: {
            themed: false,
            tag: 'svg',
            paths: 0,
            strokeWidth: '2',
            hidden: null,
          },
          slot: { tag: 'SPAN', role: null, hidden: 'true' },
        },
      }),
    ).toEqual([
      expect.stringContaining('did not draw its paths'),
      expect.stringContaining('did not expose its slot content'),
    ])
  })

  it('reports a bar chart that drops a missing value, the keyboard, or the table', () => {
    expect(
      viteAppMountProblems({
        ...passingMount,
        barChart: {
          cells: ['Open, Scan 1: 9'],
          tabStops: 4,
          bars: 4,
          focusAfterArrow: null,
          activations: [],
          table: [],
        },
      }),
    ).toEqual([
      expect.stringContaining('name every value, the missing one included'),
      expect.stringContaining('did not activate on Enter'),
      expect.stringContaining('values table did not list every value'),
    ])
  })

  it('reports link triggers turned into buttons and a drop-only zone that opens the picker', () => {
    expect(
      viteAppMountProblems({
        ...passingMount,
        // 0.7.0 gave both link triggers a button role and a tabindex.
        linkTriggers: {
          hoverCard: { tag: 'A', href: '#ada', role: 'button', tabindex: '0' },
          tooltip: {
            tag: 'A',
            href: '#release',
            role: 'button',
            tabindex: '0',
          },
        },
        dropzoneClicks: { byDefault: 1, dropOnly: 1 },
      }),
    ).toEqual([
      expect.stringContaining('GhostHoverCardTrigger rendered as a link'),
      expect.stringContaining('GhostTooltipTrigger rendered as a link'),
      expect.stringContaining('not with click-to-open off'),
    ])
  })

  it('reports the 0.9.0 components that do not work from the packed packages', () => {
    expect(
      viteAppMountProblems({
        ...passingMount,
        pinInput: {
          themed: false,
          label: null,
          partial: { cells: ['1', '2', '3', '', '', ''], submits: ['123'] },
          full: { cells: ['1', '2', '3', '4', '5', '6'], submits: [] },
        },
        promptComposer: {
          themed: true,
          sent: [],
          draft: 'When is low tide?',
          busy: { stop: false },
          idle: { stop: false },
        },
        pieChart: { slices: 0, table: [] },
        coreQuery: 'malformed, malformed:',
      }),
    ).toEqual([
      expect.stringContaining('not a themed control'),
      expect.stringContaining('send its form once'),
      expect.stringContaining('did not send its message on Enter'),
      expect.stringContaining('only while a reply was under way'),
      expect.stringContaining('did not draw three slices'),
      expect.stringContaining('@ghostvue/core/query did not check'),
    ])
  })

  it('reports a dialog that stays open and an app that never mounted', () => {
    expect(
      viteAppMountProblems({
        ...passingMount,
        mounted: false,
        dialog: {
          ...passingMount.dialog,
          open: ['Smoke dialog'],
          afterClose: ['Smoke dialog'],
        },
      }),
    ).toEqual([
      'the app did not mount into #app',
      'GhostDialogClose did not close the dialog',
    ])
  })
})

describe('optInBuildCssProblems', () => {
  // Minified the way Vite emits calm.css + base.css + selected recipes.
  const optInCss =
    '@layer ghostvue-theme{:where([data-ghost-theme=calm]){--x:1}}' +
    '@layer ghostvue-theme{:where(.ghost-themed-scope){display:contents}}' +
    '@layer ghostvue-theme{:where(.ghost-theme .ghost-button){}:where(.ghost-themed-scope .ghost-input){}}'
  const options = {
    flagship: 'calm',
    recipes: ['ghost-button', 'ghost-input'],
    absentRecipes: ['ghost-dialog', 'ghost-toast'],
  }

  it('accepts the palette, the shared base, and only the selected recipes', () => {
    expect(optInBuildCssProblems(optInCss, options)).toEqual([])
    // Formatted (unminified) output passes too.
    expect(
      optInBuildCssProblems(
        `${optInCss}\n:where(.ghost-themed-scope) {\n  display: contents;\n}`,
        options,
      ),
    ).toEqual([])
  })

  it('reports leaked all-in CSS: unrelated recipes and the default palette', () => {
    expect(
      optInBuildCssProblems(
        `${optInCss}.ghost-dialog{}[data-ghost-theme='default']{--x:2}`,
        options,
      ),
    ).toEqual([
      'unrelated `.ghost-dialog` recipe shipped; the all-in stylesheet leaked into the opt-in build',
      'default palette tokens shipped; the opt-in build should carry only the chosen flagship',
    ])
  })

  it('reports a missing base, selected recipe, or palette', () => {
    expect(
      optInBuildCssProblems(
        '@layer ghostvue-theme{.ghost-button-group{}.ghost-input{}}',
        options,
      ),
    ).toEqual([
      'no `.ghost-themed-scope { display: contents }` rule; `@ghostvue/themes/base.css` was dropped',
      'no `.ghost-button` recipe that the app imported',
      'no `[data-ghost-theme=calm]` token host',
    ])
  })
})

describe('cssTransferSize', () => {
  it('sums minified bytes and per-file gzip bytes', () => {
    const sheets = ['.a{color:red}', '.b{color:blue}'.repeat(50)]
    const size = cssTransferSize(sheets)
    expect(size.files).toBe(2)
    expect(size.minifiedBytes).toBe(sheets.join('').length)
    // Repetitive CSS compresses below its minified size.
    expect(size.gzipBytes).toBeGreaterThan(0)
    expect(size.gzipBytes).toBeLessThan(size.minifiedBytes)
    expect(cssTransferSize([])).toEqual({
      files: 0,
      minifiedBytes: 0,
      gzipBytes: 0,
    })
  })
})

describe('viteOptInMountProblems', () => {
  const optInMount: MountObservation = {
    mounted: true,
    input: { tag: 'INPUT', value: 'Ada', label: 'Workspace name' },
    button: { tag: 'BUTTON', text: 'Save' },
    ...(passingMount.dialog ? { dialog: passingMount.dialog } : {}),
    errors: [],
  }

  it('accepts Field, Input, Button, and a portaled Dialog without the all-in components', () => {
    expect(viteOptInMountProblems(optInMount)).toEqual([])
  })

  it('reports portaled dialog parts that left the palette host', () => {
    // #386 review: with the palette on an app wrapper, the overlay and content
    // teleport to <body> outside it and their recipe reads unset tokens.
    expect(
      viteOptInMountProblems({
        ...optInMount,
        dialog: {
          ...optInMount.dialog,
          portals: {
            content: { teleported: true, theme: null, themed: true },
            overlay: { teleported: false, theme: 'calm', themed: true },
          },
        },
      }),
    ).toEqual([
      'teleported GhostDialog content sits under null instead of the calm palette host, so its recipe has no tokens',
      'GhostDialog overlay was not a themed part teleported out of #app',
    ])
    expect(
      viteAppMountProblems({
        ...passingMount,
        dialog: {
          ...passingMount.dialog,
          portals: { content: null, overlay: null },
        },
      }),
    ).toEqual([
      'GhostDialog content did not render',
      'GhostDialog overlay did not render',
    ])
  })

  it('reports a missing button and runtime errors', () => {
    expect(
      viteOptInMountProblems({
        ...optInMount,
        button: null,
        errors: ['TypeError: boom'],
      }),
    ).toEqual([
      'GhostButton from @ghostvue/themes/components did not render',
      'runtime errors: TypeError: boom',
    ])
  })
})

describe('viteSkillMountProblems', () => {
  const skillMount: MountObservation = {
    skill: {
      label: 'Work email *',
      themed: true,
      empty: { status: '', invalid: null, error: null },
      taken: {
        status: '',
        invalid: 'true',
        error: 'This person is already a member.',
      },
      corrected: {
        status: 'Invited ada@example.com.',
        invalid: null,
        error: null,
      },
    },
    errors: [],
  }

  it('accepts a form that labels, checks and sends', () => {
    expect(viteSkillMountProblems(skillMount)).toEqual([])
  })

  it('reports a page without the form', () => {
    expect(viteSkillMountProblems({ errors: [] })).toHaveLength(5)
  })

  it('reports a server error that is not on the input, and runtime errors', () => {
    expect(
      viteSkillMountProblems({
        skill: {
          ...skillMount.skill,
          taken: { status: 'Invited taken@example.com.' },
        },
        errors: ['TypeError: boom'],
      }),
    ).toEqual([
      'the server error is not on the input: {"status":"Invited taken@example.com."}',
      'runtime errors: TypeError: boom',
    ])
  })
})

// Runs the real mount runner on a tiny page instead of a packed build, so it
// stays fast. Vue's production build stands in for the packed bundle: it
// swallows template-handler exceptions into console.error, which is the path
// a packed component's @click, @keydown, or @submit handler takes.
describe('vite-app mount runner', () => {
  const mountScript = fileURLToPath(
    new URL('../fixtures/consumer-packed/vite-app/mount.mjs', import.meta.url),
  )
  const vue = pathToFileURL(
    createRequire(import.meta.url).resolve(
      'vue/dist/vue.runtime.esm-browser.prod.js',
    ),
  ).href

  it('reports exceptions thrown by event handlers and fails the mount', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'ghostvue-mount-errors-'))
    try {
      await mkdir(join(outDir, 'assets'))
      await writeFile(
        join(outDir, 'index.html'),
        '<!doctype html><html><body><div id="app"></div></body></html>',
      )
      // Each handler throws once. The submit handler first reads its form
      // with the bare FormData global, as packed code would, so its message
      // proves that global is jsdom's (Node's throws a TypeError instead).
      await writeFile(
        join(outDir, 'assets', 'index.js'),
        `import { createApp, h } from ${JSON.stringify(vue)}
const fail = (message) => () => { throw new Error(message) }
createApp({
  render: () =>
    h('main', [
      h('button', { id: 'click', onClick: fail('click handler failed') }),
      h('input', { id: 'key', onKeydown: fail('keydown handler failed') }),
      h(
        'form',
        {
          id: 'form',
          onSubmit: (event) => {
            event.preventDefault()
            const read = [...new FormData(event.target)].join()
            throw new Error('submit handler failed after reading ' + read)
          },
        },
        [h('input', { name: 'q', value: 'packed' })],
      ),
      h('span', { id: 'plain' }),
    ]),
}).mount('#app')
const el = (id) => document.getElementById(id)
el('plain').addEventListener('click', fail('listener failed'))
el('click').click()
el('key').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
el('form').requestSubmit()
el('plain').click()
`,
      )

      const run = spawnSync(process.execPath, [mountScript, outDir], {
        cwd: outDir,
        encoding: 'utf8',
      })
      expect(run.status).toBe(0)
      const result = JSON.parse(
        run.stdout.trim().split('\n').pop() ?? '',
      ) as MountObservation
      const thrown = [
        'Error: click handler failed',
        'Error: keydown handler failed',
        'Error: submit handler failed after reading q,packed',
        'Error: listener failed',
      ]
      expect(result.errors).toEqual(thrown)
      expect(viteOptInMountProblems(result)).toContain(
        `runtime errors: ${thrown.join('; ')}`,
      )
      // Still printed for whoever reads the failing run.
      for (const message of thrown) {
        expect(run.stderr).toContain(message.replace('Error: ', ''))
      }
    } finally {
      await rm(outDir, { recursive: true, force: true })
    }
  })
})

describe('Nuxt auto-import declarations', () => {
  const components = [
    `export const GhostButton: typeof import("@ghostvue/vue")['GhostButton']`,
    `export const GhostDialog: typeof import("@ghostvue/vue")['GhostDialog']`,
    `export const GhostSelect: typeof import("@ghostvue/vue")['GhostSelect']`,
    `export const LazyGhostButton: LazyComponent<typeof import("@ghostvue/vue")['GhostButton']>`,
  ].join('\n')
  const imports = [
    `export { useHead } from '#app/composables/head';`,
    `export { useGhostId, useGhostToast as useGhostToast } from '@ghostvue/vue';`,
  ].join('\n')

  it('parses components.d.ts and imports.d.ts', () => {
    expect([...nuxtComponentSources(components)]).toEqual([
      ['GhostButton', '@ghostvue/vue'],
      ['GhostDialog', '@ghostvue/vue'],
      ['GhostSelect', '@ghostvue/vue'],
    ])
    expect(nuxtImportSources(imports).get('useGhostToast')).toBe(
      '@ghostvue/vue',
    )
    expect(nuxtImportSources(imports).get('useHead')).toBe(
      '#app/composables/head',
    )
  })

  it('requires components from the configured package and composables from @ghostvue/vue', () => {
    const generated = {
      components: nuxtComponentSources(components),
      imports: nuxtImportSources(imports),
    }
    expect(
      nuxtAutoImportProblems({
        ...generated,
        componentPackage: '@ghostvue/vue',
      }),
    ).toEqual([])
    expect(
      nuxtAutoImportProblems({
        ...generated,
        componentPackage: '@ghostvue/themes',
      }),
    ).toHaveLength(3)
    expect(
      nuxtAutoImportProblems({
        components: generated.components,
        imports: new Map(),
        componentPackage: '@ghostvue/vue',
      }),
    ).toEqual([
      'useGhostId() auto-imports from undefined, expected @ghostvue/vue',
      'useGhostToast() auto-imports from undefined, expected @ghostvue/vue',
    ])
  })
})

describe('nuxtPageProblems', () => {
  it('requires the server-rendered button with an SSR id', () => {
    expect(
      nuxtPageProblems(
        '<main><button class="ghost-button" data-smoke-id="smoke-v-0" type="button"><!--[-->Auto-imported<!--]--></button></main>',
      ),
    ).toEqual([])
    expect(
      nuxtPageProblems(
        '<button class="ghost-button" type="button">Auto-imported</button>',
      ),
    ).toEqual(['the auto-imported useGhostId() did not run during SSR'])
    expect(
      nuxtPageProblems('<ghostbutton>Auto-imported</ghostbutton>'),
    ).toEqual(['the auto-imported <GhostButton> did not server-render'])
  })
})

describe('eslintConsumerProblems', () => {
  const flagged = (ruleIds: string[]) =>
    ruleIds.map((ruleId) => ({ ruleId, message: `${ruleId} failed` }))

  it('requires a clean valid file and every rule on the invalid file', () => {
    expect(
      eslintConsumerProblems([
        { filePath: '/c/src/Valid.vue', messages: [] },
        {
          filePath: '/c/src/Invalid.vue',
          messages: flagged([
            'ghostvue/no-unknown-props',
            'ghostvue/no-unknown-slots',
            'ghostvue/no-undeclared-v-model',
          ]),
        },
      ]),
    ).toEqual([])
  })

  it('reports false positives, missed rules, and unrelated errors', () => {
    expect(
      eslintConsumerProblems([
        {
          filePath: 'C:\\c\\src\\Valid.vue',
          messages: flagged(['ghostvue/no-unknown-props']),
        },
        {
          filePath: 'C:\\c\\src\\Invalid.vue',
          messages: [
            ...flagged(['ghostvue/no-unknown-props']),
            { ruleId: null, message: 'Parsing error' },
          ],
        },
      ]),
    ).toEqual([
      'Valid.vue should pass, got: ghostvue/no-unknown-props: ghostvue/no-unknown-props failed',
      'Invalid.vue was not flagged by ghostvue/no-unknown-slots',
      'Invalid.vue was not flagged by ghostvue/no-undeclared-v-model',
      'Invalid.vue has non-GhostVue problems: Parsing error',
    ])
    expect(eslintConsumerProblems([])).toEqual([
      'ESLint did not lint Valid.vue',
      'ESLint did not lint Invalid.vue',
    ])
  })
})

describe('sharedPaletteBuildCssProblems', () => {
  const shared =
    '@layer ghostvue-theme.shared{:where(.ghost-theme,[data-ghost-theme]){--ghost-focus-ring-width:2px}}'
  const calm =
    '@layer ghostvue-theme.palette{:where([data-ghost-theme=calm]){--ghost-action-primary-bg:#123}}'
  const options = { palettes: ['calm'] }

  it('accepts the shared sheet and difference sheets, however the order is spelled', () => {
    expect(sharedPaletteBuildCssProblems(shared + calm, options)).toEqual([])
    // Minifiers drop or shorten the order statement when blocks imply it.
    expect(
      sharedPaletteBuildCssProblems(
        `@layer ghostvue-theme.shared;${calm}${shared}`,
        options,
      ),
    ).toEqual([])
  })

  it('rejects a palette layer ordered before the shared layer', () => {
    expect(sharedPaletteBuildCssProblems(calm + shared, options)).toEqual([
      '`ghostvue-theme.palette` is ordered before `ghostvue-theme.shared`, so shared tokens would outrank palette tokens',
    ])
  })

  it('rejects a missing shared sheet, palette host, or a leaked full sheet', () => {
    expect(sharedPaletteBuildCssProblems(calm, options)).toEqual([
      'no `@layer ghostvue-theme.shared` block; the shared palette sheet was dropped',
      'no shared token host `:where(.ghost-theme, [data-ghost-theme])`',
    ])
    expect(
      sharedPaletteBuildCssProblems(shared + calm, {
        palettes: ['calm', 'mono'],
      }),
    ).toEqual(['no `[data-ghost-theme=mono]` token host'])
    expect(
      sharedPaletteBuildCssProblems(
        `${shared}${calm}@layer ghostvue-theme{:where([data-ghost-theme=mono]){}}`,
        options,
      ),
    ).toEqual([
      'a `@layer ghostvue-theme` block shipped; a full palette sheet leaked into the difference-sheet page',
    ])
  })
})

describe('paletteGenerationProblems', () => {
  const passing = {
    sharedSheetHash: '0123456789abcdef',
    palettes: [{ name: 'acme', checked: true, browserMatches: true }],
    staleRejected: true,
  }

  it('accepts checked palettes and a rejected stale stamp', () => {
    expect(paletteGenerationProblems(passing, ['acme'])).toEqual([])
  })

  it('reports a missing, rejected or different palette, a bad hash, and an accepted stale stamp', () => {
    expect(
      paletteGenerationProblems(
        {
          sharedSheetHash: 'v0.5.0',
          palettes: [{ name: 'acme', checked: false, browserMatches: false }],
          staleRejected: false,
        },
        ['acme', 'ocean'],
      ),
    ).toEqual([
      '`sharedSheetHash` is not 16 hex digits',
      'checkPaletteSheet rejected the fresh `acme` paletteCss',
      '`@ghostvue/themes/define/browser` returned a different `acme` theme than `@ghostvue/themes/define`',
      'no `ocean` palette was generated',
      'checkPaletteSheet accepted a sheet stamped for another shared sheet',
    ])
  })
})

describe('server consumer of @ghostvue/core', () => {
  it('accepts the engine installed alone', () => {
    expect(
      coreConsumerProblems({
        installed: [
          '@ghostvue',
          '@ghostvue/core',
          '@ghostvue/core/dist/query.js',
          '@internationalized/date',
        ],
        entries: ['@ghostvue/core/query'],
      }),
    ).toEqual([])
  })

  it('reports Vue at any depth and a root entry', () => {
    expect(
      coreConsumerProblems({
        installed: [
          'vue',
          '@ghostvue/vue',
          '@ghostvue/core/node_modules/@vue/reactivity',
        ],
        entries: ['@ghostvue/core', '@ghostvue/core/query'],
      }),
    ).toEqual([
      'node_modules/vue was installed',
      'node_modules/@ghostvue/vue was installed',
      'node_modules/@ghostvue/core/node_modules/@vue/reactivity was installed',
      'the package has a root entry that would load every engine',
    ])
  })
})

describe('registryExportNames', () => {
  it('separates values from types and follows renames', () => {
    expect(
      registryExportNames([
        "export { default as GhostTag } from './GhostTag.vue'",
        "export {\n  matchQueryExpression,\n  type GhostQueryIssue,\n} from '@ghostvue/core/query'",
        "export type { GhostTagProps } from './ghost-tag'",
      ]),
    ).toEqual({
      values: ['GhostTag', 'matchQueryExpression'],
      types: ['GhostQueryIssue', 'GhostTagProps'],
    })
  })

  it('refuses a statement it cannot read', () => {
    expect(() => registryExportNames(["export * from './all'"])).toThrow(
      /Cannot read the export names/,
    )
  })
})

describe('studioThemeProblems', () => {
  const css =
    '@layer ghostvue-theme{.ghost-button{}.ghost-field{}.ghost-input{}.ghost-toast{}[data-ghost-theme=acme]{--x:1}}'
  const passing = { name: 'acme', script: true, reopened: { CSS: true } }

  it('accepts a built theme whose script and formats agree', () => {
    expect(studioThemeProblems(css, passing)).toEqual([])
  })

  it('reports a missing theme, another script result and lost settings', () => {
    expect(
      studioThemeProblems(css, {
        name: 'ocean',
        script: false,
        reopened: { CSS: true, link: false },
      }),
    ).toEqual([
      'no `[data-ghost-theme=ocean]` token host',
      'the exported script writes other CSS',
      'the link gives back other settings',
    ])
  })
})

describe('studioNuxtProblems', () => {
  it('accepts a themed page and reports one without the theme', () => {
    const page = {
      html: '<html lang="en" data-ghost-theme="acme"><button class="ghost-button">',
      css: '[data-ghost-theme=acme]{--x:1}.ghost-button{}',
    }
    expect(studioNuxtProblems(page, 'acme')).toEqual([])
    expect(studioNuxtProblems({ html: '<html>', css: '' }, 'acme')).toEqual([
      'the page does not turn `acme` on',
      'the page has no themed button',
      'no `[data-ghost-theme=acme]` token host',
      'no `.ghost-button` recipe',
    ])
  })
})
