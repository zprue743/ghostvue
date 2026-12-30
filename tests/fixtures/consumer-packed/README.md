# Packed consumer fixtures

Source for `scripts/consumer-packed-smoke.mjs` (`pnpm consumer:packed`). Each
directory is copied into a scratch project outside the monorepo, given a
`package.json` that installs the packed `@ghostvue/*` tarballs with npm, and
exercised as an external consumer would. These files are not part of the
workspace build, lint, or typecheck; the consumer's own tools check them.

- `vite-app/`: Vite + Vue app using themed Field, Input, Select, Dialog, Drawer,
  and Toast from `@ghostvue/themes`. `src/FormRecipes.vue` adds the 0.2.0 form
  additions: CheckboxGroup, a Select with a bare `multiple` attribute, and the
  native fieldset and input group recipes. `src/DataRecipes.vue` adds the 0.3.0
  data additions: a headless GhostDataGrid estimate editor whose parent
  re-sorts rows on accept, and a themed DataTable with multi-sort.
  `src/ComponentRecipes.vue` adds the 0.4.0 components: a Listbox, a
  linear Stepper, radio and checkbox choice cards, a stick-to-bottom chat log,
  a code block with Copy, prose, the shared `size` option on SegmentedControl,
  ToggleGroup, TabsList and SelectTrigger, success and warning tones on
  InlineAlert and Progress, and a range GhostDatePicker inside GhostField and
  GhostForm. `src/QueryRecipes.vue` adds the 0.5.0 headless GhostQueryBuilder
  from `@ghostvue/vue`: one field of each type, a person picker for Assignee
  through the `value` slot, app-side matching on `apply`, a saved filter kept
  as JSON, and an older saved filter that uses a retired field.
  `src/VirtualRecipes.vue` adds the 0.6.0 DataTable virtualization: a themed
  GhostDataTablePreset with `virtualization` over 10,000 local invoices, each
  with a row button, and a headless preset over one 5,000-row server page of a
  100,000-row result whose ref's `scrollToRow` jumps to the last loaded row.
  `src/GanttRecipes.vue` adds the 0.6.0 GhostGantt dragging: two editable
  tasks whose `editRequest`s the app records as text without applying them.
  `src/BoardRecipes.vue` adds the 0.7.0 GhostBoard pointer drag, on by
  default: the board does not set `pointer-drag`, and the app applies each
  accepted move and records it as text. `src/FocusRecipes.vue` adds the 0.7.0
  focus and form fixes: a themed vertical GhostToggleGroup, a required
  `multiple` GhostCombobox inside a required GhostField in a form, and a
  GhostPopover with its default portaled content followed by another button.
  `src/ShellRecipes.vue` adds the 0.8.0 components and fixes: a themed
  GhostNavigationShell and GhostDiff, a headless GhostBarChart with a missing
  value, GhostHoverCard and GhostTooltip triggers rendered as links, a themed
  and a headless GhostIcon, and two file dropzones, one with `click-to-open` off.
  `src/AssistantRecipes.vue` adds 0.9.0 components: a themed GhostPinInput
  that sends its GhostForm, a themed GhostPromptComposer, a headless
  GhostPieChart, and a saved filter checked and run with
  `@ghostvue/core/query`.
  `src/App.vue` also lists each `cssVar` from the 0.4.0 `semanticTokens`
  export, so the build fails if the packed entry drops it. The
  production bundle is mounted in jsdom by `mount.mjs`, which reads each
  form's `FormData` after selecting, resetting, disabling, or clearing, drives
  the grid with the keyboard to check that focus follows the edited row, and
  Shift+clicks sort buttons to check the order and the announced ranks. For
  the 0.4.0 components it selects with the keyboard, clicks card text, grows
  and scrolls the chat log against a small scroll model (jsdom has no layout),
  copies through a stubbed Clipboard API, and submits a rejected stay. For
  the query builder it builds a nested AND/OR filter with a negated group
  through the Field, Operator and Value controls, checks that editing the
  draft leaves the applied filter and results alone, blocks Apply with pending
  custom-editor text, saves, clears and restores the filter to the same
  matching issues, and repairs a retired-field condition before it applies.
  DataTable viewports get a second scroll model (40px rows in a 400px
  viewport, content height from `aria-rowcount`): it scrolls the local list to
  the end with a row's button focused and checks that the window stays
  bounded, ends at row 10,001 of 10,001, and keeps the focused row mounted;
  then it jumps to the end of the server page and loads the next page, which
  starts at its first row. Gantt timelines get 20px days: it drags Design's
  finish edge three days with pointer events, saves the same Finish date in
  Edit dates, and checks both propose one identical request, then presses
  Escape during a drag and checks that the release proposes nothing. Board
  parts get boxes from their rendered order (a 1000 × 700 region, 180px
  columns 200px apart, 40px cards 50px apart): it checks that movable cards
  carry the drag's touch-action without `pointer-drag`, drags Fix login to
  the end of In progress and checks the one request and the cleared hooks,
  then presses Escape during a drag and checks that the release proposes
  nothing. For the focus fixes it checks the vertical group's
  `data-orientation` (and no `aria-orientation`) and that ArrowDown moves to
  the next item; submits the labels form empty (blocked by the combobox's
  hidden input) and again with two labels chosen (submitted, with the
  visible input keeping `aria-required` but no native `required`); and
  presses Tab on the popover's last stop and Shift+Tab on its first, which
  must reach the button after the trigger and the trigger, with the popover
  still open. For 0.8.0 it adds a `matchMedia` that answers pixel `min-width`
  queries for a window width it can change: it checks the shell's rail, then
  its menu button and drawer on a narrow window, follows a drawer link (which
  must close it), and widens the window again. It reads the diff's changed
  rows and skipped-line marker; the chart's value names, one tab stop,
  ArrowRight, an Enter activation, and the values table with its totals; the
  link triggers' native role; which icon is hidden and which is named; and
  whether a click on each dropzone opens the picker. For 0.9.0 it types half a
  code and then all of it, and checks that only the full one submits; sends a
  prompt with Enter, checks that the draft is cleared, and presses Stop; and
  reads the pie chart's table and the filter's matches. `opt-in.html` is a second page, built on its own with
  `GHOSTVUE_SMOKE_VARIANT=opt-in`, that uses the opt-in theme CSS path (one
  palette, `base.css`, and selected `recipes/*.css` with components from
  `@ghostvue/themes/components`); the smoke test compares both pages' CSS
  sizes. `palettes.html` is a third, CSS-only page for the shared palette
  sheet (`GHOSTVUE_SMOKE_VARIANT=palettes`, built into `dist-palettes/`).
  `generate-palettes.mjs` first writes four `defineTheme` palettes with the
  packed `@ghostvue/themes/define`, as full sheets and as `paletteCss`
  difference sheets in `src/palettes/generated/`, and checks their stamps.
  The smoke test then rewrites `src/palettes/main.js` to build the page with
  full sheets and with `palettes/shared.css` plus difference sheets, for one,
  four, and eight palettes, and prints each size; the committed `main.js` is
  the eight-palette shared page.
  A fourth page, `skill.html`, is not committed: the smoke test writes it and
  `skill/src/` from the code blocks of the packed `@ghostvue/mcp` skill
  (`GHOSTVUE_SMOKE_VARIANT=skill`, built into `dist-skill/`).
  A fifth page, `studio.html`, is not committed either: the smoke test exports a
  theme with the code of the docs' Theme Studio, sets the page and `studio/src/`
  up with the steps that its export dialog shows
  (`GHOSTVUE_SMOKE_VARIANT=studio`, built into `dist-studio/`), runs the exported
  script, and reads the settings back from every format.
- `nuxt-app/`: Nuxt app that relies only on `@ghostvue/nuxt` auto-imports. The
  smoke test then builds it again with an exported theme and the configuration
  that Theme Studio's export dialog shows.
- `eslint/`: flat config with `@ghostvue/eslint-plugin` and one valid and one
  invalid SFC.

## Iterating on the Vite consumer

`pnpm consumer:packed` packs every package, installs each consumer into a fresh
scratch directory, and deletes it afterwards. When changing `vite-app/` (for
example `mount.mjs` or a recipe `.vue` file), install the packed Vite consumer
once into a directory you choose and iterate there. After `pnpm build`, from
the repository root:

```bash
node scripts/consumer-packed-smoke.mjs --only vite --keep ../ghostvue-vite-consumer
```

This packs the tarballs into `<dir>/pack`, installs the Vite consumer into
`<dir>/vite-app`, runs the Vite checks, and skips the Nuxt and ESLint
consumers. The directory is left in place whether the checks pass or fail, and
the script prints its path and the commands below. `<dir>` must be new or
empty; the script never deletes it, so remove it yourself when you are done.

After editing the fixture, copy it over the installed consumer (the fixture has
no `package.json`, so the installed one is kept) and rebuild and mount there:

```bash
cp -R tests/fixtures/consumer-packed/vite-app/. ../ghostvue-vite-consumer/vite-app/
cd ../ghostvue-vite-consumer/vite-app

# All-in page (dist/)
NODE_ENV=production GHOSTVUE_SMOKE_VARIANT=all-in node node_modules/vite/bin/vite.js build && node mount.mjs

# Opt-in theme CSS page (dist-opt-in/)
NODE_ENV=production GHOSTVUE_SMOKE_VARIANT=opt-in node node_modules/vite/bin/vite.js build && node mount.mjs dist-opt-in opt-in.html

# Shared palette sheet page (dist-palettes/)
node generate-palettes.mjs && NODE_ENV=production GHOSTVUE_SMOKE_VARIANT=palettes node node_modules/vite/bin/vite.js build
```

`mount.mjs` prints what it observed as JSON; the smoke script's judges are not
run there. Rerun `pnpm consumer:packed` (or the `--only vite --keep` command
with a new directory) to check the result, and after changing a package
source, since the kept tarballs do not follow `pnpm build`.
