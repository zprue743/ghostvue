// The line numbers of an excerpt (docs/components/diff-spec.md, "Line numbers
// of an excerpt amendment").
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import type { GhostDiffHunk, GhostDiffLine } from './ghost-diff'
import GhostDiff from './GhostDiff.vue'
import GhostDiffSideBySide from './GhostDiffSideBySide.vue'

const before = '1\n2\n3\n4\n5\n6\n7\n8\n9\n'
const after = before.replace('7\n', 'seven\n')

interface Given {
  line: GhostDiffLine
  hunk?: GhostDiffHunk | undefined
}

/** Both components, with what their slots were given. */
function mountDiff(component: unknown, props: Record<string, unknown>) {
  const lines = new Map<string, GhostDiffLine>()
  const below = new Map<string, Given>()
  const id = ({ change, beforeLine, afterLine }: GhostDiffLine) =>
    `${change}:${String(beforeLine)}:${String(afterLine)}`
  const wrapper = mount(
    component as never,
    {
      props,
      slots: {
        line: ({ line }: Given) => {
          lines.set(id(line), { ...line })
          return line.text
        },
        belowLine: ({ line, hunk }: Given) => {
          below.set(id(line), { line: { ...line }, hunk })
          return []
        },
      },
    } as never,
  ) as unknown as VueWrapper
  return {
    wrapper,
    lines: () => [...lines.values()],
    below: () => [...below.values()],
  }
}

/** The text of every cell of every row of the table body. */
const cells = (wrapper: VueWrapper) =>
  wrapper
    .findAll('tbody > tr')
    .map((row) =>
      row.findAll(':scope > td').map((cell) => cell.element.textContent.trim()),
    )

/** Seeded generator, so a failure repeats. */
function seeded(seed: number): (max: number) => number {
  let state = seed
  return (max) => {
    state = (state * 1103515245 + 12345) % 2147483648
    return Math.floor((state / 2147483648) * max)
  }
}

/** 1 to 15 lines out of four, so many of them repeat. */
function randomText(next: (max: number) => number): string {
  return Array.from({ length: 1 + next(15) }, () =>
    'abcd'.charAt(next(4)),
  ).join('\n')
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe.each([
  ['GhostDiff', GhostDiff],
  ['GhostDiffSideBySide', GhostDiffSideBySide],
])('%s with the starts of an excerpt', (_name, component) => {
  it('gives the same rows and slot values as hunks with those starts', () => {
    // Hunks that start at 31 and 27 skip different numbers of lines, which no
    // diff of two whole files does, so the component says so.
    vi.spyOn(console, 'warn').mockReturnValue(undefined)
    const next = seeded(7)
    for (let round = 0; round < 40; round += 1) {
      const texts = { before: randomText(next), after: randomText(next) }
      const excerpt = mountDiff(component, {
        ...texts,
        beforeStart: 31,
        afterStart: 27,
        contextLines: Infinity,
      })
      // The lines in the order of the comparison, for one hunk with all of
      // them: in the one column of GhostDiff, each row is one line.
      const ordered = mount(GhostDiff, {
        props: { ...texts, contextLines: Infinity },
      })
        .findAll('tbody > tr[data-part="line"]')
        .map((row) => ({
          change: row.attributes('data-change') as GhostDiffLine['change'],
          text: row.get('[data-part="text"]').element.textContent,
        }))
      const hunks = mountDiff(component, {
        hunks: [{ beforeStart: 31, afterStart: 27, lines: ordered }],
      })
      expect(cells(excerpt.wrapper)).toEqual(cells(hunks.wrapper))
      expect(excerpt.lines()).toEqual(hunks.lines())
      expect(excerpt.below()).toEqual(hunks.below())
    }
  })

  it('moves every number that it gives out', () => {
    const { wrapper, lines, below } = mountDiff(component, {
      before,
      after,
      beforeStart: 31,
      afterStart: 27,
    })
    const numbers = (side: string) =>
      wrapper
        .findAll(`[data-part="${side}-line"]`)
        .map((cell) => cell.element.textContent.trim())
        .filter(Boolean)
    // Line 7 of the excerpts changed, between 3 context lines.
    expect(numbers('before')).toEqual(['34', '35', '36', '37', '38', '39'])
    expect(numbers('after')).toEqual(['30', '31', '32', '33', '34', '35'])
    expect(lines().find(({ change }) => change === 'removed')?.beforeLine).toBe(
      37,
    )
    expect(lines().find(({ change }) => change === 'added')?.afterLine).toBe(33)
    expect(below().find(({ hunk }) => hunk)?.hunk).toEqual({
      index: 0,
      beforeStart: 37,
      beforeCount: 1,
      afterStart: 33,
      afterCount: 1,
    })
  })

  it('counts only lines of the excerpt in a marker', () => {
    const { wrapper } = mountDiff(component, {
      before,
      after,
      beforeStart: 31,
      afterStart: 27,
    })
    // The change follows line 6 of the excerpt, with 3 context lines.
    expect(
      wrapper.findAll('tr[data-part="gap"]').map((row) => row.text()),
    ).toEqual(['3 unchanged lines'])
  })

  it.each(
    (['beforeStart', 'afterStart'] as const).flatMap((name) =>
      [0, -4, 2.5, Number.NaN, Infinity].map((value) => [name, value] as const),
    ),
  )('counts a %s of %s as 1 and warns once', async (name, value) => {
    const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined)
    const { wrapper } = mountDiff(component, {
      before,
      after,
      [name]: value,
    })
    await wrapper.setProps({ title: 'a.ts' })
    const plain = mountDiff(component, { before, after })
    expect(cells(wrapper)).toEqual(cells(plain.wrapper))
    expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
      expect.stringContaining(
        `[ghostvue GHOST137] GhostDiff ${name} is ${String(value)},`,
      ),
    ])
  })

  it('keeps what is below a line when only a start changes', async () => {
    let mounts = 0
    const Draft = defineComponent({
      setup() {
        mounts += 1
        const draft = ref('')
        return () =>
          h('input', {
            value: draft.value,
            onInput: (event: Event) => {
              draft.value = (event.target as HTMLInputElement).value
            },
          })
      },
    })
    const wrapper = mount(
      component as never,
      {
        props: { before, after },
        slots: {
          belowLine: ({ hunk }: Given) => (hunk ? [h(Draft)] : []),
        },
      } as never,
    ) as unknown as VueWrapper
    await wrapper.get('input').setValue('half a comment')
    const input = wrapper.get('input').element
    const marker = wrapper.get('tr[data-part="gap"]').element

    await wrapper.setProps({ beforeStart: 31, afterStart: 27 })
    await nextTick()

    expect(cells(wrapper).flat()).toContain('37')
    expect(wrapper.get('input').element).toBe(input)
    expect(input.value).toBe('half a comment')
    expect(wrapper.get('tr[data-part="gap"]').element).toBe(marker)
    expect(mounts).toBe(1)
  })

  it('leaves the numbers of hunks alone', () => {
    const { wrapper, lines } = mountDiff(component, {
      hunks: [
        {
          beforeStart: 5,
          afterStart: 5,
          lines: [{ change: 'unchanged', text: 'same' }],
        },
      ],
      beforeStart: 31,
      afterStart: 27,
    })
    expect(cells(wrapper).flat()).toContain('5')
    expect(lines()[0]).toMatchObject({ beforeLine: 5, afterLine: 5 })
  })
})

describe('GhostDiffSideBySide columns', () => {
  it('makes room for the longest number of the file', () => {
    const { wrapper } = mountDiff(GhostDiffSideBySide, {
      before,
      after,
      beforeStart: 12345,
    })
    expect(wrapper.get('col').attributes('style')).toContain('width: 8ch')
  })
})
