# @ghostvue/core

The rules behind [GhostVue](https://ghostvue.dev) components as plain
functions, without Vue. Use it in an API route, a worker or a script to get the
same answer as the screen.

## Install

```bash
pnpm add @ghostvue/core
```

`@ghostvue/vue` already includes it. Keep both packages on the same version.

## Usage

```ts
import {
  defineQueryFields,
  matchQueryExpression,
  validateQueryExpression,
} from '@ghostvue/core/query'

const fields = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'estimate', label: 'Estimate', type: 'number' },
] as const)

// `body` is the filter a GhostQueryBuilder applied in the browser.
const result = validateQueryExpression(body, fields)
if (result.status === 'valid') {
  issues.filter((issue) => matchQueryExpression(result.expression, issue))
}
```

Each part has its own entry point, and there is no root import. The
[guide](https://ghostvue.dev/tooling/core) lists them.
