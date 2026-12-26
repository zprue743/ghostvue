# Act on development warnings

In development GhostVue writes misuse to the console, such as a button without
an accessible name. `onGhostDiagnostic` gives your code the same warnings, so a
test can fail on them and a tool can show them.

```ts
import { onGhostDiagnostic } from '@ghostvue/vue'

const stop = onGhostDiagnostic(({ code, level, message, url }) => {
  // code: 'GHOST161', url: 'https://ghostvue.dev/warnings#ghost161'
})
```

| Field     | Content                                                          |
| --------- | ---------------------------------------------------------------- |
| `code`    | The stable code. Match on this one.                              |
| `level`   | `'warn'` or `'error'`                                            |
| `message` | The text, without the code and the link. Its wording can change. |
| `url`     | The code's entry on the [warnings page](../warnings.md)          |

The console still shows every warning. To see them on the page, next to the
component they are about, use [X-Ray](./x-ray.md).

## Fail a test on a warning {#vitest}

This is for [Vitest](https://vitest.dev/) with Vue Test Utils. Add
`tests/ghost-diagnostics.ts`:

```ts
import { type GhostDiagnostic, onGhostDiagnostic } from '@ghostvue/vue'
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect } from 'vitest'

const diagnostics: GhostDiagnostic[] = []

onGhostDiagnostic((diagnostic) => {
  diagnostics.push(diagnostic)
})

/** The warnings since the last call. A test that expects some takes them. */
export async function takeDiagnostics(): Promise<GhostDiagnostic[]> {
  // Some warnings wait for the next update, to see the final markup.
  await flushPromises()
  return diagnostics.splice(0)
}

afterEach(async () => {
  expect(await takeDiagnostics()).toEqual([])
})
```

Load it for every test file in `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    setupFiles: ['./tests/ghost-diagnostics.ts'],
  },
})
```

A test that causes a warning now fails and prints its code, text and link. When
a test means to cause one, it takes the warning:

```ts
import { takeDiagnostics } from './ghost-diagnostics'

it('warns about a button without a name', async () => {
  mount(GhostButton)
  const codes = (await takeDiagnostics()).map(({ code }) => code)
  expect(codes).toEqual(['GHOST161'])
})
```

Some warnings appear once per test file, such as deprecations
([GHOST005](../warnings.md#ghost005)). A second test in the file with the same
problem passes until you fix the first.

## Good to know {#rules}

- A listener gets what happens after it was added. Subscribe before you mount the
  application to get everything.
- Each call is one subscription. Calling the function it returns ends that one.
- A subscription does not end when a component unmounts. Subscribe once where the
  application starts, or keep the returned function.
- If a listener throws, the component and the other listeners go on, and the
  error is reported as uncaught.
- A warning that is logged while a listener runs is not delivered. If your
  listener changes state that a GhostVue component renders, show each code once,
  or a warning from that component can repeat forever.
- On a development server a listener sees the warnings of every request. A
  message can hold values from props, so do not send it to a client.
- In production the function does nothing, and the codes and texts are not in the
  bundle. You can leave the call in place.

## Look up a code {#lookup}

The link in a warning opens its entry. A coding agent with the
[MCP server](./mcp-server.md) reads the same entry by passing the link to
`get_doc`. From the command line, with
[`@ghostvue/mcp` installed](./mcp-server.md#command-line-lookups) in the project:

```bash
npx ghostvue-mcp get-doc https://ghostvue.dev/warnings#ghost161
```
