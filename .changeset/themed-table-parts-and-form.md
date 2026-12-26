---
'@ghostvue/themes': patch
'@ghostvue/nuxt': patch
'@ghostvue/eslint-plugin': patch
'@ghostvue/mcp': patch
---

A themed app can import the table parts, `GhostDataTableViewport`, `GhostForm` with `useGhostForm`, and `GhostTooltipProvider` from `@ghostvue/themes`, next to the themed components they belong with. They are the same components as in `@ghostvue/vue`, so existing imports keep working and both can be mixed. In the themed mode of `@ghostvue/nuxt`, these names now come from `@ghostvue/themes`, and the ESLint plugin and the MCP server know the new imports.
