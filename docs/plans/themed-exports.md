# What `@ghostvue/themes` exports (specification)

**Status:** approved by @zprue743 on 2026-12-25; target 0.9.0. Proposed and
independently reviewed in
[#1107](https://github.com/zprue743/ghostvue/pull/1107). Implemented; the
generated table is in
[getting started](/getting-started#where-to-import).

**Related:** [getting started](/getting-started),
[Table](/components/table),
[DataTable virtualization](/components/data-table-virtualization),
[public API standard](/standards/public-api),
[component manifests](/architecture/component-manifest#proposed-1-3-0).

## 1. Problem {#problem}

This section describes `@ghostvue/themes` before the change.

An app with a themed table imports `GhostTable` from `@ghostvue/themes` and
its rows and cells from `@ghostvue/vue`. The split says "this part has no
theme", but the themed `GhostTable` stylesheet does style those cells. The
same app gets `GhostSelectOption` from `@ghostvue/themes`, although that is
also the unchanged headless component. A reader has no rule to predict which
package has a name.

Today `@ghostvue/vue` exports 210 components and `@ghostvue/themes` 190. Of
those 190, 162 are wrappers with visual props and 28 are the same component
object passed through. The other 20 are missing for four different reasons.

## 2. The rule {#rule}

Every public component is in exactly one category:

| Category          | Import from                           | Meaning                                                                                                 | Components today                                                                         |
| ----------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Wrapped**       | `@ghostvue/themes`                    | A themed component with its own visual props or defaults                                                | 162                                                                                      |
| **Shared**        | `@ghostvue/themes` or `@ghostvue/vue` | The same component object from both packages. It works inside a themed family and needs no visual props | 28, plus the 10 in [section 3](#added)                                                   |
| **Recipe only**   | `@ghostvue/vue`                       | Styled by an opt-in stylesheet that `default.css` leaves out                                            | `GhostBoard`, `GhostDataGrid`, `GhostGantt`, `GhostQueryBuilder`, `GhostScheduler`       |
| **Headless only** | `@ghostvue/vue`                       | Has nothing to style, or no theme yet. A written reason is required                                     | `GhostPortal`, `GhostPresence`, `GhostVisuallyHidden`, `GhostBarChart`, `GhostLineChart` |

- **Recipe only stays in `@ghostvue/vue`.** An import from `@ghostvue/themes`
  tells a reader that the styles come along. For these five they do not, and
  a missing stylesheet gives a broken layout without an error.
- **`GhostPortal`, `GhostPresence` and `GhostVisuallyHidden` stay headless
  only.** They are tools for building components: teleporting, mount timing
  and text for screen readers. None belongs to a themed family.
- **The two charts stay headless only** with the reason "no recipe yet". When
  a chart gets an opt-in recipe it becomes recipe only, without a change to
  this rule.

## 3. Added to `@ghostvue/themes` {#added}

Both `@ghostvue/themes` and `@ghostvue/themes/components` export:

| Component                                                                                                                            | Exported with it                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostTableCaption`, `GhostTableHead`, `GhostTableBody`, `GhostTableFoot`, `GhostTableRow`, `GhostTableHeaderCell`, `GhostTableCell` | `GhostTableCaptionExposed`, `GhostTableCaptionProps`, `GhostTableCellExposed`, `GhostTableCellProps`, `GhostTableHeaderCellExposed`, `GhostTableHeaderCellProps`, `GhostTableHeaderScope`, `GhostTableRowExposed`, `GhostTableRowProps`, `GhostTableSectionExposed`, `GhostTableSectionProps`                                                                                                                                     |
| `GhostDataTableViewport`                                                                                                             | `dataTableSpacerKeys`, `DataTableRowHeightMode`, `DataTableScrollAlign`, `DataTableScrollToOffsetOptions`, `DataTableScrollToRowOptions`, `DataTableSpacerKey`, `DataTableSpacerKeys`, `DataTableVirtualItem`, `DataTableVirtualRange`, `DataTableVirtualRowItem`, `DataTableVirtualSpacerItem`, `GhostDataTableViewportExposed`, `GhostDataTableViewportProps`, `GhostDataTableViewportSlotProps`, `GhostDataTableViewportSlots` |
| `GhostForm`                                                                                                                          | `useGhostForm`, `GhostFormEmits`, `GhostFormExposed`, `GhostFormInvalidPayload`, `GhostFormProps`, `GhostFormSlotProps`, `GhostFormSubmitPayload`, `GhostFormSubmitResult`, `GhostFormValidateResult`, `GhostFormValidateTrigger`, `StandardSchemaV1`, `UseGhostFormOptions`, `UseGhostFormReturn`                                                                                                                                |
| `GhostTooltipProvider`                                                                                                               | `GhostTooltipProviderProps`                                                                                                                                                                                                                                                                                                                                                                                                       |

The list is exact; a name that `@ghostvue/themes` already exports stays as it
is. It holds the types a consumer writes in app code that uses the component.
`useGhostForm` comes along because it drives a native `<form>` around the same
themed fields, as `useGhostToast` and `useGhostSelect` do for their families.
Context keys and composables for building your own markup, such as
`ghostTooltipProviderContextKey` and `useGhostTableRow`, stay in
`@ghostvue/vue`.

These are re-exports. There is no wrapper, no new prop, no new default and no
new CSS. `GhostDataTableViewport` in particular has no theme rules today: the
scroll container is plain, and the rows inside it are styled by the themed
table. This change does not alter that.

```vue
<script setup lang="ts">
import {
  GhostForm,
  GhostTable,
  GhostTableBody,
  GhostTableCell,
  GhostTableRow,
  type GhostFormSubmitPayload,
} from '@ghostvue/themes'
</script>
```

## 4. Ownership and compatibility {#compatibility}

- **`@ghostvue/vue` owns shared components.** Props, manifests, specification
  and tests stay there. `@ghostvue/themes` has no manifest for them, as for
  the 28 it already shares.
- **Additive, minor release.** Every existing import keeps working. There is
  nothing to migrate, and `@ghostvue/vue` is not deprecated as a source for
  these names.
- **Both sources can be mixed.** A `GhostTableRow` from either package works in
  a table from either package, because it is one object and one injected
  context. This needs a single installed copy of `@ghostvue/vue`, which the
  peer dependency of `@ghostvue/themes` already asks for.
- **Moving between categories.** Headless only or recipe only to shared or
  wrapped is minor. Shared to wrapped is minor only when the default look and
  the DOM stay the same. Removing a name from `@ghostvue/themes` is breaking.
- **The dependency direction stays.** `@ghostvue/vue` never names or imports
  `@ghostvue/themes`.
- **Other tools follow the export list.** The Nuxt module's themed mode, the
  ESLint plugin and the MCP lookup take the names from the public exports. In
  themed mode Nuxt then auto-imports these ten from `@ghostvue/themes`. The
  object is the same, so rendering is too.

## 5. Generated coverage table {#coverage}

The category follows from what the packages export at run time:

1. exported by `@ghostvue/themes` as a different object: wrapped;
2. exported by `@ghostvue/themes` as a re-export from `@ghostvue/vue`: shared;
3. not exported, and its family lists an opt-in recipe: recipe only;
4. otherwise: headless only, which needs a `themes.headlessOnlyReason` text in
   the family's registry file.

The registry file of a family states which of its themed names are shared, and
the generator reads that. Reading the barrel's import paths is not enough:
`GhostSubmenu` and the field parts are shared but reach the barrel through a
local file. The packed consumer in [section 6](#invariants) confirms the
stated category of all 210 components by comparing the objects.

The generator writes the table in getting started that is maintained by hand
today, one row per family, with its category, the import to use, and the
recipe or reason. `pnpm registries` fails, and names the component, when:

- a component has no category because rule 4 has no reason;
- a component has a reason but is exported or has an opt-in recipe;
- some parts of a wrapped family are not exported by `@ghostvue/themes`;
- the table is out of date.

The third check is the one that would have caught the table parts.

## 6. Rules, failing examples and evidence {#invariants}

All evidence belongs to the task that completes the themed exports.

| Rule                                                   | An example that must fail                                                             | Evidence                                                                                                                                       |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| A shared component is the same object in both packages | `GhostTableCell` gets a wrapper: `themes.GhostTableCell !== vue.GhostTableCell`       | A consumer installed from packed tarballs compares all 38 shared components from both entry points, and renders the ten new ones on the server |
| Every name in [section 3](#added) is importable        | `GhostTableFoot` is left out of `/components`                                         | The packed consumer type-checks an import of every component, helper and type                                                                  |
| Mixing sources works                                   | A `GhostTooltipProvider` from one package does not delay a tooltip from the other     | A browser test with the provider, a form with themed fields, and a table with rows from both packages                                          |
| No visual change                                       | The new exports add a rule to `default.css`, or a table cell changes                  | Theme CSS output is byte-identical before and after; existing visual baselines are unchanged                                                   |
| Apps that do not use them pay nothing                  | An app that imports only `GhostButton` from `@ghostvue/themes` grows                  | The existing per-component size budgets. The two whole-package budgets may rise by the measured re-export text                                 |
| The table matches the packages                         | `GhostTableRow` is removed from the barrel, or a new headless component has no reason | A generator test that omits each and expects the failure to name it; the packed export list is compared with the table                         |
| Existing imports stay valid                            | An import of `GhostForm` from `@ghostvue/vue` fails or warns                          | The current themed examples are type-checked before they are moved to the shorter import                                                       |

**Reporting.** A missing category fails the registry check with the component,
the expected location of the reason and the four categories. An app that
imports a recipe-only name from `@ghostvue/themes` gets the normal TypeScript
or bundler error for an unknown export. The generated table is where it finds
the right import.

## 7. Not included {#out-of-scope}

- Themed wrappers for the five recipe-only components or the charts.
- A stylesheet for the DataTable viewport.
- Per-family entry points such as `@ghostvue/themes/table`.
