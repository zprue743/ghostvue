import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import {
  GhostQueryBuilder,
  type GhostQueryBuilderExposed,
  type GhostQueryFields,
} from '../../packages/vue/src'

import IssueTriage from '../../examples/query-builder/issue-triage.vue'

/*
 * Acceptance tests for the query-builder/issue-triage example
 * (docs/components/query-builder-spec.md, "Worked example" and "Async
 * behavior"), driven through the example's own buttons and the builder's
 * public template ref. Matching runs through the example's demo search on
 * fake timers; the race tests pass a search whose responses are resolved by
 * hand, so each picks the exact completion order.
 */

type Wrapper = ReturnType<typeof mount<typeof IssueTriage>>

interface Deferred<T> {
  promise: Promise<T>
  resolve: (value: T) => void
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

/** Lets pending promise callbacks (try/finally) and renders run. */
async function flush(): Promise<void> {
  for (let i = 0; i < 5; i += 1) await Promise.resolve()
  await nextTick()
}

/** Runs the demo search's simulated latency, then the result writes. */
async function settle(): Promise<void> {
  await vi.runAllTimersAsync()
  await flush()
}

// GhostQueryBuilder is a generic SFC, so test-utils types its instance
// without the exposed API; check the methods the tests call instead.
function isBuilderExposed(
  vm: unknown,
): vm is GhostQueryBuilderExposed<GhostQueryFields> {
  return (
    typeof vm === 'object' &&
    vm !== null &&
    ['apply', 'restore', 'reset', 'clear'].every(
      (method) => typeof Reflect.get(vm, method) === 'function',
    )
  )
}

function builderOf(
  wrapper: Wrapper,
): GhostQueryBuilderExposed<GhostQueryFields> {
  const vm: unknown = wrapper.findComponent(GhostQueryBuilder).vm
  if (!isBuilderExposed(vm)) throw new Error('GhostQueryBuilder API missing')
  return vm
}

function rowIds(wrapper: Wrapper): string[] {
  return wrapper
    .findAll('tbody th[scope="row"]')
    .map((cell) => cell.text().trim())
}

function resultsStatus(wrapper: Wrapper): string {
  return wrapper.get('.qb-triage__results > [role="status"]').text()
}

function savedStatus(wrapper: Wrapper): string {
  return wrapper
    .get('[aria-labelledby="qb-triage-saved-heading"] > [role="status"]')
    .text()
}

/**
 * Finds a button by its accessible name: `aria-label` when present (the
 * builder's Remove buttons show a short label and carry the full name there),
 * otherwise its text.
 */
function button(wrapper: Wrapper, name: string | RegExp) {
  const accessibleName = (candidate: ReturnType<Wrapper['find']>) =>
    (candidate.attributes('aria-label') ?? candidate.text())
      .replace(/\s+/g, ' ')
      .trim()
  const found = wrapper
    .findAll('button')
    .find((candidate) =>
      typeof name === 'string'
        ? accessibleName(candidate) === name
        : name.test(accessibleName(candidate)),
    )
  if (!found) throw new Error(`missing button ${String(name)}`)
  return found
}

/** The example's default filter, with NOT on the urgent group and extra root rules. */
function urgentFilter(not: boolean, ...extra: readonly object[]) {
  return {
    version: 1,
    root: {
      kind: 'group',
      id: 'g-root',
      combinator: 'and',
      not: false,
      children: [
        {
          kind: 'rule',
          id: 'r-status',
          field: 'status',
          operator: 'is',
          value: 'open',
        },
        {
          kind: 'group',
          id: 'g-urgent',
          combinator: 'or',
          not,
          children: [
            {
              kind: 'rule',
              id: 'r-priority',
              field: 'priority',
              operator: 'is',
              value: 'high',
            },
            {
              kind: 'rule',
              id: 'r-overdue',
              field: 'overdue',
              operator: 'is',
              value: true,
            },
          ],
        },
        ...extra,
      ],
    },
  }
}

async function applyFilter(wrapper: Wrapper): Promise<void> {
  await wrapper.get('form').trigger('submit')
  await flush()
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('query-builder/issue-triage', () => {
  it('applies, saves separately and reopens a grouped filter with the same IDs', async () => {
    vi.useFakeTimers()
    const wrapper = mount(IssueTriage, { attachTo: document.body })
    await flush()
    // The default filter is applied at revision 1 and searched on mount.
    expect(resultsStatus(wrapper)).toBe('Loading results for revision 1…')
    expect(rowIds(wrapper)).toEqual([])
    await settle()
    // Open AND (High priority OR Overdue). GV-103 would match if the
    // grouping were lost and read as (Open AND High) OR Overdue.
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-102'])
    expect(resultsStatus(wrapper)).toBe('Revision 1: 2 issues match.')
    expect(
      button(wrapper, 'Save filter').attributes('disabled'),
    ).toBeUndefined()

    // Negate the urgent group in the draft: the applied results stay, and
    // Save says it stores the applied filter.
    const builder = builderOf(wrapper)
    builder.restore(urgentFilter(true))
    await flush()
    expect(builder.dirty).toBe(true)
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-102'])
    await button(wrapper, 'Save applied filter').trigger('click')
    expect(savedStatus(wrapper)).toBe(
      'Saved the applied filter as “My filter 4”.',
    )

    // Apply the negated draft: Open AND NOT (High OR Overdue), then save it.
    await applyFilter(wrapper)
    await settle()
    expect(rowIds(wrapper)).toEqual(['GV-104', 'GV-105'])
    await button(wrapper, 'Save filter').trigger('click')
    expect(savedStatus(wrapper)).toBe(
      'Saved the applied filter as “My filter 5”.',
    )

    // Reopening each saved filter restores and applies it with its IDs: the
    // first saved while the draft was dirty, so it holds what was applied.
    await button(wrapper, 'Open “My filter 4”').trigger('click')
    await settle()
    expect(savedStatus(wrapper)).toBe('Opened “My filter 4”.')
    expect(builder.revision).toBe(3)
    expect(builder.applied?.root.children[1]).toMatchObject({ not: false })
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-102'])
    expect(builder.dirty).toBe(false)

    await button(wrapper, 'Open “My filter 5”').trigger('click')
    await settle()
    expect(builder.revision).toBe(4)
    // The saved filter kept NOT on its group.
    expect(builder.applied?.root.children[1]).toMatchObject({ not: true })
    expect(rowIds(wrapper)).toEqual(['GV-104', 'GV-105'])
    wrapper.unmount()
  })

  it('keeps a negated group through save and restore', async () => {
    vi.useFakeTimers()
    const wrapper = mount(IssueTriage, { attachTo: document.body })
    await button(wrapper, 'Open “Open, hide archived and unassigned”').trigger(
      'click',
    )
    await settle()
    // GV-102 is excluded by its empty assignee; GV-104's null assignee is
    // missing, not empty, so it stays.
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-104', 'GV-105'])
    const builder = builderOf(wrapper)
    const saved = JSON.stringify(builder.applied)
    await button(wrapper, 'Save filter').trigger('click')
    await button(wrapper, 'Open “Urgent open issues”').trigger('click')
    await settle()
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-102'])
    await button(wrapper, 'Open “My filter 4”').trigger('click')
    await settle()
    expect(JSON.stringify(builder.applied)).toBe(saved)
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-104', 'GV-105'])
    wrapper.unmount()
  })

  it('blocks Apply on a restored retired field until the rule is removed, keeping prior results', async () => {
    vi.useFakeTimers()
    const wrapper = mount(IssueTriage, { attachTo: document.body })
    await settle()
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-102'])

    await button(wrapper, 'Open “Last quarter triage”').trigger('click')
    await flush()
    const builder = builderOf(wrapper)
    expect(builder.revision).toBe(1)
    expect(builder.issues.map((issue) => issue.code)).toEqual(['field-retired'])
    expect(savedStatus(wrapper)).toMatch(/needs repair/)
    expect(wrapper.find('[data-retired]').exists()).toBe(true)

    await applyFilter(wrapper)
    await settle()
    expect(builder.revision).toBe(1)
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-102'])
    expect(resultsStatus(wrapper)).toMatch(
      /^Revision 1: 2 issues match\. These are the previous filter's results/,
    )

    await button(wrapper, /^Remove condition 2: Severity/).trigger('click')
    await flush()
    expect(builder.issues).toEqual([])
    await applyFilter(wrapper)
    await settle()
    expect(builder.revision).toBe(2)
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-102'])
    expect(JSON.stringify(builder.applied)).not.toContain('severity')
    wrapper.unmount()
  })

  it('matches every issue once the last condition of an OR root is removed', async () => {
    vi.useFakeTimers()
    const wrapper = mount(IssueTriage, { attachTo: document.body })
    await settle()
    const builder = builderOf(wrapper)
    builder.restore(
      {
        version: 1,
        root: {
          kind: 'group',
          id: 'g-root',
          combinator: 'or',
          not: false,
          children: [
            {
              kind: 'rule',
              id: 'r-overdue',
              field: 'overdue',
              operator: 'is',
              value: true,
            },
          ],
        },
      },
      { apply: true },
    )
    await settle()
    expect(rowIds(wrapper)).toEqual(['GV-102', 'GV-103'])

    await button(wrapper, /^Remove condition 1: Overdue/).trigger('click')
    await flush()
    await applyFilter(wrapper)
    await settle()
    // The empty root keeps its OR combinator but means "no conditions".
    expect(builder.applied?.root).toMatchObject({
      combinator: 'or',
      children: [],
    })
    expect(rowIds(wrapper)).toEqual([
      'GV-101',
      'GV-102',
      'GV-103',
      'GV-104',
      'GV-105',
    ])
    expect(resultsStatus(wrapper)).toBe('Revision 3: 5 issues match.')
    wrapper.unmount()
  })

  it('keeps the applied results when a date range has only one end', async () => {
    vi.useFakeTimers()
    const wrapper = mount(IssueTriage, { attachTo: document.body })
    await settle()
    const builder = builderOf(wrapper)
    builder.restore(
      urgentFilter(false, {
        kind: 'rule',
        id: 'r-due',
        field: 'dueDate',
        operator: 'between',
        value: { start: '2026-12-01', end: null },
      }),
    )
    await flush()
    const result = builder.apply({ focus: false })
    expect(result.ok).toBe(false)
    expect(builder.issues.map((issue) => issue.code)).toEqual([
      'value-incomplete',
    ])
    await settle()
    expect(builder.revision).toBe(1)
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-102'])
    wrapper.unmount()
  })

  it('reports a saved filter with invalid JSON without changing the builder', async () => {
    vi.useFakeTimers()
    const wrapper = mount(IssueTriage, { attachTo: document.body })
    await settle()
    const builder = builderOf(wrapper)
    const draft = builder.draft
    // Stands in for truncated text read back from storage.
    const parse = vi.spyOn(JSON, 'parse').mockImplementationOnce(() => {
      throw new SyntaxError('Unexpected end of JSON input')
    })
    await button(wrapper, 'Open “Urgent open issues”').trigger('click')
    await flush()
    expect(parse).toHaveBeenCalledOnce()
    expect(savedStatus(wrapper)).toBe('“Urgent open issues” cannot be opened.')
    expect(builder.draft).toBe(draft)
    expect(builder.revision).toBe(1)
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-102'])

    // Valid JSON still opens normally afterwards.
    await button(wrapper, 'Open “Urgent open issues”').trigger('click')
    await settle()
    expect(savedStatus(wrapper)).toBe('Opened “Urgent open issues”.')
    expect(builder.revision).toBe(2)
    wrapper.unmount()
  })

  it('asks before opening a saved filter over unapplied edits', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const wrapper = mount(IssueTriage, { attachTo: document.body })
    const builder = builderOf(wrapper)
    expect(builder.dirty).toBe(false)
    builder.restore(urgentFilter(true))
    await flush()
    expect(builder.dirty).toBe(true)
    await button(wrapper, 'Open “Urgent open issues”').trigger('click')
    expect(confirm).toHaveBeenCalledOnce()
    expect(builder.draft.root.children[1]).toMatchObject({ not: true })
    expect(builder.revision).toBe(1)

    confirm.mockReturnValue(true)
    await button(wrapper, 'Open “Urgent open issues”').trigger('click')
    expect(builder.revision).toBe(2)
    expect(builder.draft.root.children[1]).toMatchObject({ not: false })
    wrapper.unmount()
  })

  it('shows only the latest applied filter when searches resolve out of order', async () => {
    const calls: { ids: Deferred<string[]> }[] = []
    const searchIssues = vi.fn(() => {
      const ids = deferred<string[]>()
      calls.push({ ids })
      return ids.promise
    })
    const wrapper = mount(IssueTriage, {
      attachTo: document.body,
      props: { searchIssues },
    })
    const builder = builderOf(wrapper)

    // The mount search for revision 1 answers first.
    calls[0]?.ids.resolve(['GV-101', 'GV-102'])
    await flush()

    // A: Open AND (High priority OR Overdue), revision 2.
    await applyFilter(wrapper)
    // B: Open AND Overdue, revision 3.
    await button(wrapper, /^Remove condition 1: Priority/).trigger('click')
    await flush()
    await applyFilter(wrapper)
    expect(searchIssues).toHaveBeenCalledTimes(3)
    expect(builder.revision).toBe(3)
    expect(resultsStatus(wrapper)).toBe('Loading results for revision 3…')
    expect(
      wrapper
        .get('[role="region"][aria-labelledby="qb-triage-results-heading"]')
        .attributes('aria-busy'),
    ).toBe('true')

    calls[2]?.ids.resolve(['GV-102'])
    await flush()
    expect(rowIds(wrapper)).toEqual(['GV-102'])
    expect(resultsStatus(wrapper)).toBe('Revision 3: 1 issue matches.')

    // The older, slower response lands last and is discarded.
    calls[1]?.ids.resolve(['GV-101', 'GV-102'])
    await flush()
    expect(rowIds(wrapper)).toEqual(['GV-102'])
    expect(resultsStatus(wrapper)).toBe('Revision 3: 1 issue matches.')
    expect(
      wrapper
        .get('[role="region"][aria-labelledby="qb-triage-results-heading"]')
        .attributes('aria-busy'),
    ).toBe('false')
    wrapper.unmount()
  })

  it('keeps the newer loading state when an older search finishes first', async () => {
    const calls: Deferred<string[]>[] = []
    const searchIssues = vi.fn(() => {
      const ids = deferred<string[]>()
      calls.push(ids)
      return ids.promise
    })
    const wrapper = mount(IssueTriage, {
      attachTo: document.body,
      props: { searchIssues },
    })
    // Revision 1 (the mount search) is still pending when revision 2 starts.
    await applyFilter(wrapper)
    calls[0]?.resolve(['GV-101'])
    await flush()
    // Revision 1 is stale: no rows from it, and revision 2 is still loading.
    expect(rowIds(wrapper)).toEqual([])
    expect(resultsStatus(wrapper)).toBe('Loading results for revision 2…')
    calls[1]?.resolve(['GV-101', 'GV-102'])
    await flush()
    expect(rowIds(wrapper)).toEqual(['GV-101', 'GV-102'])
    wrapper.unmount()
  })
})
