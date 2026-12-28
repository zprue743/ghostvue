import type {
  GhostQueryDeepReadonly,
  GhostQueryDraft,
  GhostQueryDraftNode,
} from './ghost-query-builder'
import { findQueryNode } from '@ghostvue/core/query'

type FrozenDraft = GhostQueryDeepReadonly<GhostQueryDraft>
type FrozenNode = GhostQueryDeepReadonly<GhostQueryDraftNode>

/** Levels of groups in a node, counting itself. A rule has none. */
function groupLevels(node: FrozenNode): number {
  return node.kind === 'rule'
    ? 0
    : 1 + Math.max(0, ...node.children.map(groupLevels))
}

/**
 * Whether a rule or nested group may move into a group. The one rule behind
 * `moveNode` and the `groups` of the `item-actions` slot, so a refused target
 * is never offered (docs/components/query-builder-spec.md
 * §Duplicate and move amendment):
 *
 * - a group never moves into itself or a group inside it;
 * - nothing nests deeper than `maxDepth`, unless the item ends up no deeper
 *   than it was. A restored filter can already be too deep, and moving
 *   something out of the deepest groups has to stay possible.
 */
export function canMoveQueryNode(
  draft: FrozenDraft,
  nodeId: string,
  groupId: string,
  maxDepth: number,
): boolean {
  const from = findQueryNode(draft, nodeId)
  const to = findQueryNode(draft, groupId)
  if (!from?.parent || to?.node.kind !== 'group') return false
  if (
    from.node.kind === 'group' &&
    findQueryNode({ version: 1, root: from.node }, groupId)
  )
    return false
  // The item sits one level below its group, before and after the move.
  return (
    to.depth + groupLevels(from.node) <= maxDepth || to.depth + 1 <= from.depth
  )
}
