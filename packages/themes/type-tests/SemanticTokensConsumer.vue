<script setup lang="ts">
/*
 * Type test for the `semanticTokens` export. A token inspector reads every
 * public custom property name straight from the export: no `'cssVar' in t`
 * guard and no cast, because primitives (which have no `cssVar`) are not in
 * it. `vue-tsc` checks this file through `pnpm typecheck`.
 */
import {
  semanticTokens,
  type SemanticToken,
  type SemanticTokenName,
  type TokenName,
  type tokens,
} from '../src'

const cssVars: readonly `--ghost-${string}`[] = Object.values(
  semanticTokens,
).map((token) => token.cssVar)

const rows = Object.values(semanticTokens).map((token: SemanticToken) => ({
  name: token.name,
  cssVar: token.cssVar,
  tier: token.tier satisfies 'semantic',
  light: token.value.light,
}))

// Keys keep their literal names, and each entry is the `tokens` entry itself.
const primaryBg: (typeof tokens)['action.primary.bg'] =
  semanticTokens['action.primary.bg']
const primaryBgVar: '--ghost-action-primary-bg' = primaryBg.cssVar

// Every semantic token name is also a `tokens` key.
function toTokenName(name: SemanticTokenName): TokenName {
  return name
}
const firstName = toTokenName('text.default')

// @ts-expect-error primitives are catalog-only and not semantic tokens
const primitiveName: SemanticTokenName = 'color.primary.700'
</script>

<template>
  <ul :data-first="firstName" :data-primary="primaryBgVar">
    <li v-for="row in rows" :key="row.name" :data-tier="row.tier">
      {{ row.cssVar }}: {{ row.light }}
    </li>
  </ul>
  <p>{{ cssVars.length }} {{ primitiveName }}</p>
</template>
