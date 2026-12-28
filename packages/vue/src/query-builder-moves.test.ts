import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'

import type {
  GhostQueryDeepReadonly,
  GhostQueryDraftNode,
} from './ghost-query-builder'
import {
  defineQueryFields,
  matchQueryExpression,
  validateQueryExpression,
} from '@ghostvue/core/query'
import { canMoveQueryNode } from './query-builder-moves'
import { useGhostQueryBuilder } from './use-ghost-query-builder'

/*
 * `duplicateNode` and `moveNode`
 * (docs/components/query-builder-spec.md §Duplicate and move amendment,
 * "Invariants and evidence"). What the component adds, focus and
 * announcements, is covered by GhostQueryBuilderItemActions.test.ts and
 * tests/e2e/query-builder-item-actions.spec.ts.
 */

type Node = GhostQueryDeepReadonly<GhostQueryDraftNode>

const fields = defineQueryFields([
  { id: 'a', label: 'A', type: 'boolean' },
  { id: 'b', label: 'B', type: 'number' },
  { id: 'c', label: 'C', type: 'date' },
] as const)

const rule = (
  id: string,
  field = 'a',
  operator = 'is',
  value: unknown = true,
) =>
  value === undefined
    ? { kind: 'rule', id, field, operator }
    : { kind: 'rule', id, field, operator, value }

const group = (
  id: string,
  children: unknown[],
  combinator: 'and' | 'or' = 'and',
  not = false,
) => ({ kind: 'group', id, combinator, not, children })

const filter = (root: unknown) => ({ version: 1, root })

function nodes(root: Node): Node[] {
  return root.kind === 'group'
    ? [root, ...root.children.flatMap(nodes)]
    : [root]
}

/** `root(x, g(y, h(z)), w)`: ids and structure only. */
function shape(node: Node): string {
  return node.kind === 'rule'
    ? node.id
    : `${node.not ? '!' : ''}${node.id}(${node.children.map(shape).join(' ')})`
}

function setup(
  defaultExpression: unknown,
  options: Partial<Parameters<typeof useGhostQueryBuilder>[0]> = {},
) {
  const scope = effectScope()
  const onApply = vi.fn()
  const builder = scope.run(() =>
    useGhostQueryBuilder({ fields, defaultExpression, onApply, ...options }),
  )
  if (!builder) throw new Error('no builder')
  return {
    builder,
    onApply,
    shape: () => shape(builder.draft.value.root),
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('duplicateNode', () => {
  it('inserts a copy of a nested group after it, with new ids and nothing shared', () => {
    const { builder, shape } = setup(
      filter(
        group('root', [
          rule('first'),
          group(
            'g',
            [
              rule('half', 'b', 'between', { min: 1, max: null }),
              rule('stored', 'c', 'on', { some: ['odd', 'value'] }),
              group('inner', [rule('deep')], 'or'),
            ],
            'or',
            true,
          ),
          rule('last'),
        ]),
      ),
    )
    const before = builder.draft.value
    const copyId = builder.duplicateNode('g')

    const [, original, copy, last] = builder.draft.value.root.children
    if (original?.kind !== 'group' || copy?.kind !== 'group') {
      throw new Error('expected two groups')
    }
    expect(copy.id).toBe(copyId)
    expect(last?.id).toBe('last')
    // The untouched original is shared with the previous draft.
    expect(original).toBe(before.root.children[1])

    const ids = nodes(builder.draft.value.root).map((node) => node.id)
    expect(new Set(ids).size).toBe(ids.length)
    const strip = (node: Node): unknown =>
      node.kind === 'group'
        ? { ...node, id: '', children: node.children.map(strip) }
        : { ...node, id: '' }
    expect(strip(copy)).toEqual(strip(original))
    expect(nodes(copy).every((node) => Object.isFrozen(node))).toBe(true)

    // Editing the copy leaves the original alone.
    const [half, stored] = copy.children
    if (!half || !stored) throw new Error('expected children')
    builder.setValue(half.id, { min: 5, max: 6 })
    builder.removeNode(stored.id)
    builder.setNot(copy.id, false)
    expect(builder.draft.value.root.children[1]).toBe(original)
    expect(shape()).toMatch(/^root\(first !g\(half stored inner\(deep\)\) /)
  })

  it('replaces ids that createId repeats', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { builder } = setup(
      filter(group('root', [group('g', [rule('r')])])),
      {
        createId: () => 'same',
      },
    )
    builder.duplicateNode('g')
    const ids = nodes(builder.draft.value.root).map((node) => node.id)
    expect(ids).toHaveLength(5)
    expect(new Set(ids).size).toBe(5)
    expect(ids).toContain('same')
    expect(error).toHaveBeenCalledTimes(1)
    expect(error.mock.calls[0]?.join(' ')).toContain('GHOST041')
  })

  it('shows on the copy what it shows on the original, without uncommitted text', () => {
    const { builder } = setup(
      filter(
        group('root', [
          rule('gone', 'retired', 'is', 'x'),
          rule('n', 'b', 'equals', 1),
        ]),
      ),
    )
    // A restored problem shows at once, on the copy too.
    const copyId = builder.duplicateNode('gone')
    expect(builder.shownIssues.value.map((issue) => issue.nodeId)).toEqual([
      'gone',
      copyId,
    ])

    builder.setPending('n', 'Finish the number.')
    const numberCopy = builder.duplicateNode('n')
    builder.apply()
    const byNode = new Map(
      builder.shownIssues.value.map((issue) => [issue.nodeId, issue.code]),
    )
    expect(byNode.get('n')).toBe('value-pending')
    expect(byNode.has(numberCopy ?? '')).toBe(false)
  })
})

describe('moveNode', () => {
  it('moves within a group, counting places without the moved node', () => {
    const { builder, shape } = setup(
      filter(group('root', [rule('x'), rule('y'), rule('z')])),
    )
    expect(builder.moveNode('x', 'root', 1)).toBe(true)
    expect(shape()).toBe('root(y x z)')
    expect(builder.moveNode('y', 'root')).toBe(true)
    expect(shape()).toBe('root(x z y)')
    expect(builder.moveNode('y', 'root', 0)).toBe(true)
    expect(shape()).toBe('root(y x z)')
    expect(builder.moveNode('z', 'root', -5)).toBe(true)
    expect(shape()).toBe('root(z y x)')
    expect(builder.moveNode('z', 'root', 99)).toBe(true)
    expect(shape()).toBe('root(y x z)')
  })

  it('returns false and keeps the draft when nothing moves', () => {
    const { builder } = setup(filter(group('root', [rule('x'), rule('y')])))
    const before = builder.draft.value
    expect(builder.moveNode('y', 'root')).toBe(false)
    expect(builder.moveNode('x', 'root', 0)).toBe(false)
    expect(builder.moveNode('x', 'root', -1)).toBe(false)
    expect(builder.draft.value).toBe(before)
  })

  it('never changes the results within a group', () => {
    // A small deterministic generator, so a failure can be repeated.
    let seed = 7
    const random = (below: number): number => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return Math.floor((seed / 2147483648) * below)
    }
    let counter = 0
    const randomNode = (depth: number): unknown => {
      counter += 1
      const id = `n${String(counter)}`
      if (depth < 3 && random(3) === 0) {
        const children = Array.from({ length: 1 + random(3) }, () =>
          randomNode(depth + 1),
        )
        return group(id, children, random(2) ? 'and' : 'or', random(3) === 0)
      }
      if (random(4) === 0) return rule(id, 'b', 'isMissing', undefined)
      return random(2)
        ? rule(id, 'a', 'is', random(2) === 0)
        : rule(id, 'b', random(2) ? 'lessThan' : 'notEquals', random(4))
    }
    const records = [undefined, true, false].flatMap((a) =>
      [undefined, 0, 1, 2, 3].map((b) => ({ a, b })),
    )
    const results = (root: unknown): boolean[] => {
      const result = validateQueryExpression(filter(root), fields)
      if (result.status !== 'valid') throw new Error(result.status)
      return records.map((record) =>
        matchQueryExpression(result.expression, record),
      )
    }

    let moves = 0
    for (let round = 0; round < 40; round += 1) {
      const root = group(
        'root',
        Array.from({ length: 2 + random(3) }, () => randomNode(2)),
        random(2) ? 'and' : 'or',
        random(3) === 0,
      )
      const { builder } = setup(filter(root))
      const before = results(builder.draft.value.root)
      for (const parent of nodes(builder.draft.value.root)) {
        if (parent.kind !== 'group') continue
        for (const child of parent.children) {
          if (builder.moveNode(child.id, parent.id, random(4))) moves += 1
          expect(results(builder.draft.value.root)).toEqual(before)
        }
      }
    }
    expect(moves).toBeGreaterThan(40)
  })

  it('puts every item in every offered group once, and refuses every other group', () => {
    // `too` is one level deeper than maxDepth allows, as in a restored filter.
    const root = group('root', [
      rule('r1'),
      group('g1', [rule('r2'), group('g2', [rule('r3')], 'or')], 'or'),
      group('g3', [
        group('g4', [rule('r4'), group('too', [rule('r5')])]),
        rule('r6'),
      ]),
    ])
    const maxDepth = 3
    const all = nodes(setup(filter(root)).builder.draft.value.root)
    const groups = all.filter((node) => node.kind === 'group')
    let offered = 0
    let refused = 0
    for (const item of all.slice(1)) {
      for (const target of groups) {
        const { builder } = setup(filter(root), { maxDepth })
        const before = builder.draft.value
        const allowed = canMoveQueryNode(before, item.id, target.id, maxDepth)
        const alreadyLast = target.children.at(-1)?.id === item.id
        const moved = builder.moveNode(item.id, target.id)
        expect(moved, `${item.id} to ${target.id}`).toBe(
          allowed && !alreadyLast,
        )
        if (!moved) {
          if (!allowed) refused += 1
          expect(builder.draft.value).toBe(before)
          continue
        }
        offered += 1
        const after = nodes(builder.draft.value.root)
        // Nothing is lost or doubled, and ids and values stay.
        expect(after.map((node) => node.id).sort()).toEqual(
          all.map((node) => node.id).sort(),
        )
        const place = after.find((node) => node.id === target.id)
        if (place?.kind !== 'group') throw new Error('target is gone')
        const last = place.children.at(-1)
        expect(last && shape(last)).toBe(shape(item))
        // Everything else keeps its order.
        const inside = new Set(nodes(item).map((node) => node.id))
        const rest = (list: Node[]) =>
          list.map((node) => node.id).filter((id) => !inside.has(id))
        expect(rest(after)).toEqual(rest(all))
      }
    }
    expect(offered).toBeGreaterThan(20)
    expect(refused).toBeGreaterThan(10)
  })

  it('refuses its own groups and more depth, but lets a too deep item move up or sideways', () => {
    const deep = filter(
      group('root', [
        group('a', [group('b', [group('c', [group('d', [rule('r')])])])]),
        group('e', [group('f', [group('g', [rule('s')])])]),
        rule('t'),
      ]),
    )
    const can = (item: string, target: string) => {
      const { builder } = setup(deep, { maxDepth: 3 })
      const before = builder.draft.value
      const moved = builder.moveNode(item, target)
      if (!moved) expect(builder.draft.value).toBe(before)
      return moved
    }
    expect(can('a', 'a')).toBe(false)
    expect(can('a', 'c')).toBe(false)
    // `t` may go down to level 3, not to 4.
    expect(can('t', 'f')).toBe(true)
    expect(can('t', 'g')).toBe(false)
    // `d` is on level 5: up, and sideways to a group on the same level as its own.
    expect(can('d', 'root')).toBe(true)
    expect(can('d', 'b')).toBe(true)
    expect(can('d', 'g')).toBe(true)
    // `c` holds another group, so it would only add to the depth.
    expect(can('c', 'g')).toBe(false)
    expect(can('c', 'f')).toBe(true)
  })

  it('turns NOT off on a group it empties, and the group blocks Apply', () => {
    const { builder, shape } = setup(
      filter(group('root', [rule('x'), group('g', [rule('y')], 'or', true)])),
    )
    expect(builder.moveNode('y', 'root', 0)).toBe(true)
    expect(shape()).toBe('root(y x g())')
    const result = builder.apply()
    expect(result.ok).toBe(false)
    expect(builder.issues.value).toMatchObject([
      { nodeId: 'g', code: 'group-empty' },
    ])
  })

  it('drops uncommitted text only when the item changes groups', () => {
    const { builder } = setup(
      filter(
        group('root', [
          group('g', [
            rule('x', 'b', 'equals', 1),
            rule('y', 'b', 'equals', 2),
          ]),
          rule('z', 'b', 'equals', 3),
        ]),
      ),
    )
    for (const id of ['x', 'y', 'z']) builder.setPending(id, 'Finish it.')
    const pending = () => builder.issues.value.map((issue) => issue.nodeId)
    builder.moveNode('x', 'g')
    expect(pending()).toEqual(['y', 'x', 'z'])
    builder.moveNode('x', 'root')
    expect(pending()).toEqual(['y', 'z'])
    // A group takes its conditions along.
    builder.addGroup('root')
    const added = builder.draft.value.root.children.at(-1)?.id ?? ''
    builder.moveNode('g', added)
    expect(pending()).not.toContain('y')
    expect(pending()).toContain('z')
  })
})

describe('both edits', () => {
  it('change only the draft', () => {
    const { builder, onApply } = setup(
      filter(group('root', [rule('x'), group('g', [rule('y')])])),
      { applyDefault: true },
    )
    const applied = builder.applied.value
    expect(builder.dirty.value).toBe(false)
    builder.moveNode('x', 'g')
    expect(builder.dirty.value).toBe(true)
    builder.reset()
    builder.duplicateNode('g')
    expect(builder.dirty.value).toBe(true)
    expect(builder.applied.value).toBe(applied)
    expect(builder.revision.value).toBe(1)
    expect(onApply).not.toHaveBeenCalled()
  })

  it('do nothing and warn for the root and unknown ids', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { builder } = setup(filter(group('root', [rule('x')])))
    const before = builder.draft.value
    expect(builder.duplicateNode('root')).toBeNull()
    expect(builder.duplicateNode('nope')).toBeNull()
    expect(builder.moveNode('root', 'root')).toBe(false)
    expect(builder.moveNode('nope', 'root')).toBe(false)
    expect(builder.moveNode('x', 'nope')).toBe(false)
    // A condition is no target.
    expect(builder.moveNode('x', 'x')).toBe(false)
    expect(builder.draft.value).toBe(before)
    expect(warn).toHaveBeenCalledTimes(6)
    for (const call of warn.mock.calls) {
      expect(call.join(' ')).toContain('GHOST040')
    }
  })

  it('do nothing while disabled or read-only', () => {
    const disabled = ref(true)
    const readonly = ref(false)
    const { builder } = setup(filter(group('root', [rule('x'), rule('y')])), {
      disabled,
      readonly,
    })
    const before = builder.draft.value
    expect(builder.duplicateNode('x')).toBeNull()
    expect(builder.moveNode('x', 'root')).toBe(false)
    disabled.value = false
    readonly.value = true
    expect(builder.duplicateNode('x')).toBeNull()
    expect(builder.moveNode('x', 'root')).toBe(false)
    expect(builder.draft.value).toBe(before)
    readonly.value = false
    expect(builder.moveNode('x', 'root')).toBe(true)
  })
})
