# Development diagnostics: `onGhostDiagnostic`

**Status:** Approved by @zprue743 on 2026-12-26 as merged in
[PR #1213](https://github.com/zprue743/ghostvue/pull/1213). Built as
[`onGhostDiagnostic`](../tooling/diagnostics.md). The rest of this note is the
proposal as approved, so "today" describes GhostVue before the change.

## Problem

In development GhostVue reports misuse in the console, with a code, a text and a
link. A person who watches the console sees it. A test, an error overlay or a
coding agent does not: it has to replace `console.warn` and take the text apart.
That also catches warnings from other libraries, and it breaks when the wording
changes.

## Existing coverage

| Need                               | Today                                                                                     |
| ---------------------------------- | ----------------------------------------------------------------------------------------- |
| Read a warning while developing    | The console: `[ghostvue GHOST001] … See <link>`                                           |
| Look up a code                     | The [warnings page](../warnings.md), generated from the source, with one heading per code |
| Look up a code from a coding agent | `get_doc` of the [MCP server](../tooling/mcp-server.md) reads one heading of that page    |
| See the warnings of the open page  | [Ghost X-Ray](./x-ray.md) lists them                                                      |
| Act on a warning in code           | Nothing                                                                                   |

The gap is the last row: one function.

## Contract

```ts
/** One GhostVue development warning. */
export interface GhostDiagnostic {
  /** Stable code, such as `GHOST001`. Never reused. */
  code: string
  level: 'warn' | 'error'
  /** The text with its values filled in, without the code and the link. */
  message: string
  /** The code's entry on the warnings page. */
  url: string
}

/** Calls `listener` for each diagnostic from now on. Returns the unsubscribe function. */
export function onGhostDiagnostic(
  listener: (diagnostic: GhostDiagnostic) => void,
): () => void
```

Both are exports of `@ghostvue/vue`.

```ts
// Fail a test that causes a GhostVue warning.
const diagnostics: GhostDiagnostic[] = []
let stop: () => void

beforeEach(() => {
  diagnostics.length = 0
  stop = onGhostDiagnostic((diagnostic) => diagnostics.push(diagnostic))
})
afterEach(() => {
  stop()
  expect(diagnostics).toEqual([])
})
```

### Rules

1. **The console does not change.** Every diagnostic is still logged, once,
   before the listeners run. A listener cannot hide it.
2. **Every logged diagnostic reaches every listener**, synchronously and in
   order, as a new frozen object. Some warnings are logged only once per page or
   test file, such as deprecations (`GHOST005`) and a few from shared
   composables; a listener that is added later does not get them again, and a
   second test with the same problem passes.
3. **Nothing is replayed.** A listener gets what happens after it was added.
   Subscribe before the application mounts to get everything.
4. **Each call is one subscription.** Adding the same function twice calls it
   twice. The returned function removes its own subscription, can be called more
   than once, and works while a diagnostic is being delivered.
5. **A listener cannot break the component.** If it throws, the other listeners
   and the component go on, and the error is rethrown in its own task, where the
   browser's or the test runner's handler for uncaught errors sees it.
6. **No loop inside a listener.** A diagnostic that is logged while a listener
   runs is not delivered. A listener that causes one later, for example because
   it changes state that a GhostVue component renders, has to guard against that
   itself, such as by showing each code once.
7. **It is not tied to a component.** Subscribing in `setup` does not
   unsubscribe on unmount. Call it once where the application starts, or keep
   the returned function.

### On the server {#server}

It works there too, so a server rendering test can use it. Listeners belong to
the JavaScript realm, like the console, so in a development server they see the
warnings of every request. A message can hold values from props. Do not
subscribe per request and do not send a listener's data to a client. In
production there is nothing to share.

### In production {#production}

The function does nothing and returns a function that does nothing. The list of
listeners, the texts and the codes are not in the bundle, by the same
`process.env.NODE_ENV` branch that removes the warnings today. An application
may therefore leave the call in place. It costs about 0.02 kB (estimate) when it
is imported and nothing otherwise.

### The link {#link}

**Fix.** Each warning links to a file on GitHub, because no documentation site
existed when that was written. The link changes to
`https://ghostvue.dev/warnings#ghost001`. The page and its headings are the
same, the site shows the released version, and `GHOST_CODE_DOCS_URL` is the only
place that has the address. The page's text also says "`GHOST0xx`", while codes
now go beyond `GHOST200`; it becomes `GHOSTnnn`.

### Ghost X-Ray {#x-ray}

X-Ray keeps its own list of the last 100 warnings, because it can start after
they were logged. Both are fed from the one place that logs, and X-Ray uses
`GhostDiagnostic` in place of a second type, `GhostXrayDiagnostic`, with the
same four fields. X-Ray was not built when this was approved, so nothing had to migrate. Whichever is
built first adds the type.

## Behavior and evidence

| Invariant                                   | Violating example                                                       | Evidence the implementation supplies                                                                                              |
| ------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| A listener gets what the console gets.      | A warning that is logged directly, past the shared function, is missed. | Unit: a known warning from a mounted component, compared with the console; a check that only one place in the package logs.       |
| Unsubscribing leaves nothing behind.        | A listener removed during delivery is kept.                             | Unit: remove itself, remove another, remove twice, the same function twice. With no listener left, the internal set is empty.     |
| A failing listener harms nobody.            | A component does not render because a listener threw.                   | Vue: a throwing listener before a working one, during `setup`; the component renders and the error is reported once.              |
| A listener that logs a warning itself ends. | The call stack overflows.                                               | Unit.                                                                                                                             |
| Production has no collector and no texts.   | The set of listeners or a message stays in the bundle.                  | Packed production build that calls the function, searched for a message text and a marker; a development build must contain both. |
| Every link works.                           | A code without a heading, or an address that is not the site.           | The generated page has a heading for each code, and the documentation link check covers it.                                       |
| Server rendering is unaffected.             | A listener changes the markup or is called for a request in production. | Render twice on the server with a listener, in development and in production.                                                     |

## Compatibility

Additive minor release for `@ghostvue/vue`. The fields of `GhostDiagnostic` are
public. The wording of `message` is not: match on `code`. `code` is a `string`
and not a union of all codes, so that adding or retiring a code is not a type
error in an application. A tool that matches the GitHub address in the console
text has to change it, and the Changeset says so.

## Declined

| Capability                                    | Reason                                                                                                                       |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Exporting the catalog of codes                | Each diagnostic carries its text and link, and the page lists all codes. An export would publish more than 160 texts as API. |
| Turning off or filtering the console output   | A warning that nobody sees helps nobody. The browser's console can filter.                                                   |
| The component that caused it                  | Many warnings come from events or composables, where the component is not known. X-Ray attaches those it can prove.          |
| Diagnostics in production                     | They are texts for developers. Production errors belong to the application's error reporting.                                |
| A Vue plugin or a prop on the config provider | A warning can come before either exists.                                                                                     |
| A `get_warning` tool in the MCP server        | `get_doc` reads one heading of the warnings page. A second tool would cost every agent session its description.              |

## Approved choices

1. One function in `@ghostvue/vue`, only active in development.
2. The console output stays as it is, apart from the address of the link.
3. X-Ray and this function share one type and one source.
