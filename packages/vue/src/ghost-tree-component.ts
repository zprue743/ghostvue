import GhostTreeSfc from './GhostTree.vue'
import type { GhostTreeSelectionMode } from './ghost-tree'

/*
 * `h(GhostTree<'multiple'>, …)` picks `Mode` directly instead of inferring it
 * from `selectionMode`. Without that prop the tree runs in single mode and
 * emits one string to an array handler, so that instantiation must pass it.
 * Other type arguments add no requirement. Mirrors the themed GhostTree.
 */
type ExplicitTreeArgProps<Mode extends GhostTreeSelectionMode> = [
  Mode,
] extends ['multiple']
  ? { selectionMode: 'multiple' }
  : unknown

type Sfc<
  Mode extends GhostTreeSelectionMode,
  Deselect extends boolean,
> = typeof GhostTreeSfc<Mode, Deselect>

type Tail<T extends unknown[]> = T extends [unknown?, ...infer Rest]
  ? Rest
  : never

/**
 * Headless tree: the `GhostTree.vue` SFC itself, re-typed so that
 * `h(GhostTree<'multiple'>, …)` must also pass `selectionMode: 'multiple'`, the
 * prop that makes the tree emit an array. Templates and `h(GhostTree, …)`
 * without a type argument are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-tree.ts` because the
// SFC imports that module. See `ghost-select-component.ts`.
export const GhostTree = GhostTreeSfc as <
  Mode extends GhostTreeSelectionMode = 'single',
  Deselect extends boolean = false,
>(
  // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- type-aware lint cannot resolve .vue modules, so it sees these props as `any`; vue-tsc checks the real type.
  props: Parameters<Sfc<Mode, Deselect>>[0] & ExplicitTreeArgProps<Mode>,
  ...rest: Tail<Parameters<Sfc<Mode, Deselect>>>
) => ReturnType<Sfc<Mode, Deselect>>
