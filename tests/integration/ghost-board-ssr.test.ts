/** @vitest-environment jsdom */

import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import type {
  BoardCard,
  BoardColumn,
  BoardMoveOutcome,
} from '../../packages/vue/src/ghost-board'
import GhostBoard from '../../packages/vue/src/GhostBoard.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * GhostBoard SSR and hydration (docs/components/board-spec.md, "SSR
 * tests"): deterministic server markup, no dialog, pending state or
 * announcement on the server, and hydration that never moves focus.
 */

const columns: BoardColumn[] = [
  { id: 'triage', title: 'Triage' },
  { id: 'todo', title: 'To do' },
  { id: 'done', title: 'Done' },
]

const cards: BoardCard[] = [
  { id: 'crash', columnId: 'triage', title: 'Crash on save' },
  { id: 'login', columnId: 'todo', title: 'Fix login' },
  { id: 'docs', columnId: 'todo', title: 'Update docs', movable: false },
]

const requestMove = (): BoardMoveOutcome => ({ status: 'accepted' })

const board = (pointerDrag?: boolean) =>
  defineComponent({
    setup() {
      return () =>
        h('div', [
          h('button', { id: 'outside', type: 'button' }, 'Outside'),
          h(GhostBoard, {
            'aria-label': 'Triage board',
            columns,
            cards,
            requestMove,
            headingLevel: 2,
            ...(pointerDrag === undefined ? {} : { pointerDrag }),
          }),
        ])
    },
  })

const fixture = board()

describe('GhostBoard SSR hydration', () => {
  it('hydrates the board without mismatch, dialog, pending state or focus change', async () => {
    await expectSsrHydration(fixture, {
      assertServerHtml: (html) => {
        expect(html).toContain('role="region"')
        expect(html).toContain('aria-label="Triage board"')
        expect(html).toContain('<h2')
        expect(html).not.toContain('role="dialog"')
        expect(html).not.toContain('data-pending')
        expect(html).not.toContain('data-move-error')
        expect(html).toMatch(/role="status"[^>]*>(?:<!--[^>]*-->|\s)*<\/span>/)
        // No Move to… on a card that is not movable.
        expect(html.match(/data-part="move-button"/g)).toHaveLength(2)
      },
      assertHydrated: (container) => {
        expect(document.activeElement).toBe(document.body)
        expect(container.querySelectorAll('[data-part="column"]')).toHaveLength(
          3,
        )
        expect(document.querySelector('[data-board-part="dialog"]')).toBeNull()
      },
    })
  })

  it('renders only the behavioral styles of movable cards with pointerDrag, and no drag state', async () => {
    // `undefined` is the default, which turns dragging on (spec PD1).
    for (const pointerDrag of [undefined, true, false]) {
      const on = pointerDrag !== false
      await expectSsrHydration(board(pointerDrag), {
        assertServerHtml: (html) => {
          expect(html).not.toMatch(
            /data-dragging|data-drop-|--ghost-board-drag/,
          )
          const styled = html.match(/touch-action:pan-x pan-y/g) ?? []
          // Two movable cards; the read-only card gets no drag styles.
          expect(styled).toHaveLength(on ? 2 : 0)
        },
        assertHydrated: (container) => {
          expect(document.activeElement).toBe(document.body)
          expect(container.querySelector('[data-dragging]')).toBeNull()
          const docs = container.querySelector<HTMLElement>(
            '[data-card-id="docs"]',
          )
          expect(docs?.style.getPropertyValue('touch-action')).toBe('')
          const login = container.querySelector<HTMLElement>(
            '[data-card-id="login"]',
          )
          expect(login?.style.getPropertyValue('touch-action')).toBe(
            on ? 'pan-x pan-y' : '',
          )
        },
      })
    }
  })
})
