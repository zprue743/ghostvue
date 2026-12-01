---
'@ghostvue/themes': minor
---

`@ghostvue/themes` exports `semanticTokens`, the semantic entries of `tokens` with the same keys and objects, plus `SemanticToken` and `SemanticTokenName` types. Every entry has a `cssVar`, so `Object.values(semanticTokens).map((token) => token.cssVar)` type-checks without an `'cssVar' in token` guard or a cast. `tokens` is unchanged and still includes the primitives, which have no `cssVar`.
