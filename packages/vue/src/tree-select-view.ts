import type { GhostTreeSelectItem } from './ghost-tree-select'

/** An item with its place in the tree. Items with a repeated value have none. */
export interface TreeSelectNode {
  readonly item: GhostTreeSelectItem
  readonly parent: TreeSelectNode | undefined
  readonly children: readonly TreeSelectNode[]
  readonly level: number
  /** The item has children, loaded or not. */
  readonly branch: boolean
}

export interface TreeSelectIndex {
  readonly roots: readonly TreeSelectNode[]
  readonly byValue: ReadonlyMap<string, TreeSelectNode>
}

/** A visible item. `children` is empty while a branch is closed. */
export interface TreeSelectRow {
  readonly node: TreeSelectNode
  readonly expanded: boolean
  readonly match: boolean
  readonly children: readonly TreeSelectRow[]
}

/** Reads the items once. The first item in tree order keeps a repeated value. */
export function indexTreeSelectItems(
  items: readonly GhostTreeSelectItem[],
  onRepeated: (value: string) => void,
): TreeSelectIndex {
  const byValue = new Map<string, TreeSelectNode>()

  function read(
    source: readonly GhostTreeSelectItem[],
    parent: TreeSelectNode | undefined,
  ): TreeSelectNode[] {
    const nodes: TreeSelectNode[] = []
    for (const item of source) {
      if (byValue.has(item.value)) {
        onRepeated(item.value)
        continue
      }
      const children: TreeSelectNode[] = []
      const node: TreeSelectNode = {
        item,
        parent,
        children,
        level: (parent?.level ?? 0) + 1,
        branch: Boolean(item.hasChildren) || Boolean(item.children?.length),
      }
      byValue.set(item.value, node)
      nodes.push(node)
      children.push(...read(item.children ?? [], node))
    }
    return nodes
  }

  return { roots: read(items, undefined), byValue }
}

/** From the root to `node`. */
export function treeSelectPath(
  node: TreeSelectNode | undefined,
): GhostTreeSelectItem[] {
  const path: GhostTreeSelectItem[] = []
  for (let current = node; current; current = current.parent) {
    path.unshift(current.item)
  }
  return path
}

/** The tree without a search: branches are open as `isExpanded` says. */
export function browseTreeSelect(
  nodes: readonly TreeSelectNode[],
  isExpanded: (value: string) => boolean,
): TreeSelectRow[] {
  return nodes.map((node) => {
    const expanded = node.branch && isExpanded(node.item.value)
    return {
      node,
      expanded,
      match: false,
      children: expanded ? browseTreeSelect(node.children, isExpanded) : [],
    }
  })
}

/**
 * The tree during a search: matches and their ancestors, with those ancestors
 * open. `toggled` holds the branches the user opened or closed in this view.
 */
export function searchTreeSelect(
  { roots, byValue }: TreeSelectIndex,
  matches: (item: GhostTreeSelectItem) => boolean,
  toggled: ReadonlyMap<string, boolean>,
): { rows: TreeSelectRow[]; matchCount: number } {
  const matching = new Set<TreeSelectNode>()
  const leadsToMatch = new Set<TreeSelectNode>()
  for (const node of byValue.values()) {
    if (!matches(node.item)) continue
    matching.add(node)
    for (
      let ancestor = node.parent;
      ancestor && !leadsToMatch.has(ancestor);
      ancestor = ancestor.parent
    ) {
      leadsToMatch.add(ancestor)
    }
  }

  /** `reached`: shown because the user opened a match above. */
  function toRow(node: TreeSelectNode, reached: boolean): TreeSelectRow {
    const match = matching.has(node)
    const choice = toggled.get(node.item.value)
    const expanded = node.branch && (choice ?? leadsToMatch.has(node))
    // A found branch that the user opens leads on to all its children.
    const showAll = choice === true && (match || reached)
    const children = expanded
      ? node.children.filter(
          (child) => showAll || matching.has(child) || leadsToMatch.has(child),
        )
      : []
    return {
      node,
      expanded,
      match,
      children: children.map((child) => toRow(child, showAll)),
    }
  }

  return {
    rows: roots
      .filter((node) => matching.has(node) || leadsToMatch.has(node))
      .map((node) => toRow(node, false)),
    matchCount: matching.size,
  }
}

/** Visible rows from top to bottom. */
export function* walkTreeSelectRows(
  rows: readonly TreeSelectRow[],
): Generator<TreeSelectRow, void> {
  for (const row of rows) {
    yield row
    yield* walkTreeSelectRows(row.children)
  }
}
