/*
 * Spacer row keys for DataTable virtualization (spec "Types"). Kept in a
 * module of its own so the package entry can export the frozen object without
 * pulling the viewport's windowing code into tables that never import it.
 */

const before: unique symbol = /* @__PURE__ */ Symbol(
  'ghost-data-table-spacer-before',
)
const between: unique symbol = /* @__PURE__ */ Symbol(
  'ghost-data-table-spacer-between',
)
const after: unique symbol = /* @__PURE__ */ Symbol(
  'ghost-data-table-spacer-after',
)

/**
 * Vue keys of the three spacer positions. One frozen object, created once per
 * module, so keys stay stable across windows.
 */
// Pure annotations keep the symbols out of bundles that never use them.
export const dataTableSpacerKeys = /* @__PURE__ */ Object.freeze({
  before,
  between,
  after,
})
