/** @vitest-environment node */

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/*
 * Inventory of the `as` prop (docs/standards/typescript.md#polymorphic-as).
 * Each unstyled component that takes `as` either types its target's attributes
 * and has type tests, or is listed below with the reason it does not.
 */

const root = resolve(import.meta.dirname, '../..')
const vueSrc = join(root, 'packages/vue/src')
const themesSrc = join(root, 'packages/themes/src')
const fixtures = join(root, 'packages/themes/type-tests-strict')

/** Structure around other parts: an element target is enough. */
const structural = [
  ...['Accordion', 'Collapsible', 'HoverCard', 'Tabs', 'Tooltip', 'Popover'],
  ...['Combobox', 'CommandPalette', 'ContextMenu', 'Dialog', 'Drawer'],
  ...['DropdownMenu', 'Menubar', 'Select'],
].map((family) => `Ghost${family}Content`)

const exclusions: Record<string, readonly string[]> = {
  'content panels': structural,
  'groups, labels, titles and separators': [
    'GhostBreadcrumbSeparator',
    'GhostCalendarHeading',
    'GhostComboboxEmpty',
    'GhostComboboxGroup',
    'GhostComboboxLabel',
    'GhostCommandPaletteEmpty',
    'GhostCommandPaletteGroup',
    'GhostCommandPaletteLabel',
    'GhostCommandPaletteSeparator',
    'GhostCommandPaletteTitle',
    'GhostContextMenuGroup',
    'GhostContextMenuLabel',
    'GhostContextMenuRadioGroup',
    'GhostContextMenuSeparator',
    'GhostDialogDescription',
    'GhostDialogTitle',
    'GhostDrawerDescription',
    'GhostDrawerTitle',
    'GhostDropdownMenuGroup',
    'GhostDropdownMenuLabel',
    'GhostDropdownMenuRadioGroup',
    'GhostDropdownMenuSeparator',
    'GhostFieldDescription',
    'GhostFieldError',
    'GhostFieldLabel',
    'GhostListboxGroup',
    'GhostListboxLabel',
    'GhostMenubarGroup',
    'GhostMenubarLabel',
    'GhostMenubarRadioGroup',
    'GhostMenubarSeparator',
    'GhostSelectGroup',
    'GhostSelectLabel',
    'GhostSeparator',
  ],
  'containers, lists and overlays': [
    'GhostBreadcrumb',
    'GhostBreadcrumbItem',
    'GhostBreadcrumbList',
    'GhostCalendarGrid',
    'GhostCalendarHeader',
    'GhostCheckboxGroup',
    'GhostCommandPaletteList',
    'GhostCommandPaletteOverlay',
    'GhostDialogOverlay',
    'GhostDrawerOverlay',
    'GhostEmptyState',
    'GhostInlineAlert',
    'GhostInteractiveSurface',
    'GhostListbox',
    'GhostMenubar',
    'GhostRadioGroup',
    'GhostScrollArea',
    'GhostScrollSpy',
    'GhostScrollSpyItem',
    'GhostScrollSpyList',
    'GhostSegmentedControl',
    'GhostTabsList',
    'GhostToastViewport',
    'GhostToggleGroup',
    'GhostToolbar',
    'GhostTree',
    'GhostTreeGroup',
    'GhostTreeItem',
  ],
  'static text and pictures': [
    'GhostAvatar',
    'GhostBreadcrumbPage',
    'GhostSkeleton',
    'GhostVisuallyHidden',
  ],
  // The grid owns the date, the roving focus and the selection of a day. Its
  // slot customizes what a day shows.
  'calendar days': ['GhostCalendarCell'],
}

function read(path: string): string {
  return readFileSync(path, 'utf8')
}

/** `GhostTabsTrigger` to `ghost-tabs-trigger`. */
function kebab(name: string): string {
  return name.replace(/(?!^)([A-Z])/g, '-$1').toLowerCase()
}

const withTarget = readdirSync(vueSrc)
  .filter((file) => /^Ghost\w+\.vue$/.test(file))
  .map((file) => ({
    name: file.replace('.vue', ''),
    source: read(join(vueSrc, file)),
  }))
  // The prop itself, or its `withDefaults` entry when an interface declares it.
  .filter(({ source }) => /^\s+as(\?: |: ['(])/m.test(source))

const typed = withTarget
  .filter(({ source }) => source.includes('GhostAsAttributes<'))
  .map(({ name }) => name)
const excluded = Object.values(exclusions).flat()

const fixtureSource = readdirSync(fixtures)
  .filter((file) => file.startsWith('PolymorphicAs'))
  .map((file) => read(join(fixtures, file)))
  .join('\n')

describe('`as` targets', () => {
  it('types the target of every component that is not listed as an exclusion', () => {
    expect(typed.length).toBeGreaterThan(40)
    expect(withTarget.map(({ name }) => name).sort()).toEqual(
      [...typed, ...excluded].sort(),
    )
  })

  it.each(typed)('%s has a type test for a target', (name) => {
    expect(fixtureSource).toMatch(
      new RegExp(`<Ghost(Headless)?${name.slice(5)}\\s[^>]*\\bas=`),
    )
  })

  it.each(
    typed.filter((name) => existsSync(join(themesSrc, `${kebab(name)}.ts`))),
  )('the themed %s types its target too', (name) => {
    expect(read(join(themesSrc, `${kebab(name)}.ts`))).toMatch(
      /GhostThemedPolymorphicComponent<|GhostAsAttributes</,
    )
  })

  it('covers every part that can be disabled with a click on a disabled link', () => {
    const covered = read(join(themesSrc, 'disabled-link-targets.test.ts'))
    const missing = withTarget
      .filter(({ name }) => typed.includes(name))
      .filter(({ source }) =>
        /^\s+disabled\?: |context\.disabled/m.test(source),
      )
      .map(({ name }) => name)
      .filter((name) => !covered.includes(name))
    expect(missing).toEqual([
      // Text fields, not links.
      'GhostComboboxInput',
      'GhostCommandPaletteInput',
      // `disabled` turns off the overlay; a link still navigates.
      'GhostContextMenuTrigger',
      'GhostHoverCardTrigger',
      // Takes a tag only.
      'GhostListboxOption',
      'GhostTooltipTrigger',
    ])
  })
})
