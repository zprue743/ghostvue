# IDs and controllable state

Headless components share two primitives from `@ghostvue/vue`: `useGhostId` and
`useControllableState`. They are named ESM exports. `@ghostvue/vue` must not
import `@ghostvue/themes`.

Component composables stay `useGhost*` (`useGhostButton`) per ADR 0003. These two
are not a component contract, so they do not take that prefix:

- `useGhostId` keeps `Ghost` because the generated token enters the DOM in the
  library namespace.
- `useControllableState` is a generic Vue state helper, so the descriptive
  name is the public name.

`GhostCheckbox` uses `useControllableState` for `modelValue`. `useGhostId` is
unused there: Field (GHO-71) will own label/control ids, and until then
Checkbox passes `id` through as a native attribute. `GhostCollapsible` (GHO-86) uses both helpers for `open` and trigger/content ids.

## `useGhostId(prefix?, id?)`

Wraps Vue 3.5 `useId()`. Generated ids are unique per app and stable across
SSR and hydration. `useId()` always runs, even when `id` is set, so Vue's
per-instance counter cannot drift between server and client trees.

- Default prefix is `ghost` (id namespace, not Shoelace `sl-`).
- A non-empty `id` wins. `undefined` and `''` fall back to a generated id.
- Do not call `useId()` inside `computed`; `useGhostId` calls it at setup.

```ts
const id = useGhostId('ghost-checkbox', () => props.id)
```

## `useControllableState`

Returns a writable computed. Assignment is the write path, matching
`defineModel`.

`defineModel` / `useModel` bind one prop on the current component and detect
control from whether the parent passed v-model. Headless components need a
separately named `default*` prop and a helper other composables can call.
Control here is: **`prop()` is defined**. `undefined` is uncontrolled. `null`
is a real controlled value (for example a cleared date). `prop` is a getter
(`() => props.open`), not a `MaybeRef`, so a function value cannot be
inferred as `Value`.

### Prop and emit names

| Role            | Prop         | Emit                | Uncontrolled initial |
| --------------- | ------------ | ------------------- | -------------------- |
| Value           | `modelValue` | `update:modelValue` | `defaultValue`       |
| Open / expanded | `open`       | `update:open`       | `defaultOpen`        |
| Pressed         | `pressed`    | `update:pressed`    | `defaultPressed`     |

Boolean props omit `is`/`has`. Do not invent a second write channel for the
same state.

```ts
const open = useControllableState({
  prop: () => props.open,
  defaultValue: () => props.defaultOpen ?? false,
  onChange: (value) => {
    emit('update:open', value)
  },
})

open.value = true
```

### Update timing

The setter is **synchronous**, like `defineModel`:

1. Skip when `Object.is(current, next)` — no double-emit.
2. Uncontrolled: write local state immediately.
3. Call `onChange` (the component's `emit`) before the setter returns.

Parent prop updates, and watchers/`nextTick` work that depends on them, run
after flush. Controlled mode does not write local state; if the parent
ignores the emit, the getter still returns the prop.

`defaultValue` is the initial uncontrolled value only. Later changes are
ignored.

Switching controlled ↔ uncontrolled after setup is unsupported. In
development the composable reports [GHOST001](../warnings.md#ghost001) and keeps
the last rendered value so the UI does not snap to `default*`.

#### A `v-model` that starts empty {#empty-v-model}

> **Amendment** ([approved
> 2026-12-25](https://github.com/zprue743/ghostvue/pull/1084) by @zprue743, not
> implemented yet): this rule covers every root. Until it ships, only a root
> that passes `allowControlledAdoption: true` (`GhostScrollSpy`) follows it, and
> the others report GHOST001 on the first pick.

A `v-model` bound to a ref that starts `undefined` is the usual way to begin
with no value. The root starts uncontrolled, and when the parent applies the
root's own write, the root becomes controlled without reporting GHOST001,
because the binding existed from the start. "Own write" means that the new prop
equals the last value the root passed to `onChange`, compared after `toRaw`: the
same value, or an array with the same items in the same order. Several roots
emit a copy of their array, so identity is not enough.

Any other switch still reports GHOST001: a parent that sets a value unprompted
or a different value, and a return to `undefined` where that is not a controlled
empty value. A component spec that calls switching unsupported means these
switches.

`allowControlledAdoption` then has no effect. It stays in the type, marked
`@deprecated`, so existing calls compile.

Tests: the first pick on an empty `v-model` logs nothing in single and multiple
Select and Listbox, CheckboxGroup, multiple ToggleGroup, Tabs, and Gantt
`expanded`. A value set unprompted, a different value, and an unsupported return
to `undefined` each still log GHOST001 once.
