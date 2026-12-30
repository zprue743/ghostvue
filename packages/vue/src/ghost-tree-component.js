import GhostTreeSfc from './GhostTree.vue';
/**
 * Headless tree: the `GhostTree.vue` SFC itself, re-typed so that
 * `h(GhostTree<'multiple'>, …)` must also pass `selectionMode: 'multiple'`, the
 * prop that makes the tree emit an array. Templates and `h(GhostTree, …)`
 * without a type argument are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-tree.ts` because the
// SFC imports that module. See `ghost-select-component.ts`.
export const GhostTree = GhostTreeSfc;
