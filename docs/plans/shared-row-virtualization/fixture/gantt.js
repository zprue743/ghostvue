/* global document, window */

/*
 * Gantt prototype with windowed, variable-height rows (shared row
 * virtualization note, "Gantt variable-height trace"). It keeps the shipped
 * GhostGantt structure that matters for alignment: the task list and the
 * timeline are cells of the SAME row on ONE scroll surface, so a bar is
 * aligned with its task by layout rather than by scroll synchronization. The
 * treegrid has one Tab stop with a roving `tabindex` on rows, and focusing a
 * row reveals it with the minimum (`nearest`) scroll.
 *
 * Deliberate departures from the shipped component, all recorded in the note:
 * labels wrap (the shipped recipe fixes the row height), the list is flat
 * (collapse is a row-set change, like insertion), the header sits outside the
 * scroller (pre-body size 0), and connectors are positioned from the size
 * index in pixels instead of whole rows, because whole-row geometry cannot
 * describe wrapped rows.
 */

import { createRowWindow } from './row-window.js'

const dayWidth = 12
const words =
  'plan review draft verify package publish audit migrate document test'.split(
    ' ',
  )

function label(index, lines) {
  // 1 to 4 wrapped lines in a 180px Task cell, deterministic per index.
  const wordCount = [2, 7, 13, 19][lines - 1]
  return Array.from(
    { length: wordCount },
    (_, k) => words[(index + k) % words.length],
  ).join(' ')
}

export function mountGantt(root, params) {
  const count = Number(params.get('rows') ?? 300)
  const buildIndex = 150
  const rows = []
  for (let index = 0; index < count; index += 1) {
    if (index === buildIndex) {
      rows.push({
        id: 'build',
        title: 'Build: compile the release candidate and run the suite',
        start: index % 120,
        days: 3,
      })
      continue
    }
    const number = index < buildIndex ? index + 1 : index
    rows.push({
      id: `task-${String(number)}`,
      title: `Task ${String(number)} ${label(index, (index % 4) + 1)}`,
      start: (index * 3) % 120,
      days: 2 + (index % 5),
    })
  }
  let inserted = 0
  let activeId = rows[0].id

  root.innerHTML = `
    <button type="button" data-action="insert">Insert five tasks above Build</button>
    <div class="gantt">
      <div class="gantt-head" aria-hidden="true">
        <span>Task</span><span>Dates</span><span>Timeline</span>
      </div>
      <div role="treegrid" aria-label="Release plan" class="viewport" data-viewport>
        <div class="content"></div>
        <div class="connectors" aria-hidden="true"></div>
      </div>
    </div>
    <button type="button">After the chart</button>
  `
  const viewport = root.querySelector('[data-viewport]')
  const content = root.querySelector('.content')
  const connectorLayer = root.querySelector('.connectors')

  /*
   * Connectors between consecutive mounted tasks, positioned from the size
   * index (`offsetOf(i) + size / 2`), never from the DOM. The trace compares
   * them with the bars' measured centers to show that pixel offsets from the
   * shared index keep timeline geometry aligned with wrapped rows.
   */
  function drawConnectors() {
    connectorLayer.replaceChildren()
    const window = rowWindow.window
    if (!window) return
    const index = rowWindow.sizeIndex
    for (let i = window.start; i < window.end - 1; i += 1) {
      const from = rowWindow.rows[i]
      const to = rowWindow.rows[i + 1]
      const y1 = (index.offsetOf(i) + index.offsetOf(i + 1)) / 2
      const y2 = (index.offsetOf(i + 1) + index.offsetOf(i + 2)) / 2
      const line = document.createElement('div')
      line.className = 'connector'
      line.dataset.from = from.id
      line.dataset.to = to.id
      line.style.insetBlockStart = `${String(y1)}px`
      line.style.blockSize = `${String(y2 - y1)}px`
      line.style.insetInlineStart = `${String(300 + (from.start + from.days) * dayWidth)}px`
      connectorLayer.append(line)
    }
  }

  const rowWindow = createRowWindow({
    viewport,
    content,
    rows,
    mode: 'measured',
    rowHeight: 32,
    overscan: 5,
    windowed: params.get('window') !== 'off',
    anchorOnInsert: params.get('anchor') !== 'off',
    renderRow(row) {
      const element = document.createElement('div')
      element.setAttribute('role', 'row')
      element.setAttribute('aria-level', '1')
      element.className = 'gantt-row'
      element.innerHTML = `
        <div role="rowheader" class="title"></div>
        <div role="gridcell" class="dates"></div>
        <div role="gridcell" class="timeline" aria-hidden="true"><div class="bar"></div></div>
      `
      element.querySelector('.title').textContent = row.title
      element.querySelector('.dates').textContent =
        `Day ${String(row.start + 1)}, ${String(row.days)} days`
      const bar = element.querySelector('.bar')
      bar.style.insetInlineStart = `${String(row.start * dayWidth)}px`
      bar.style.inlineSize = `${String(row.days * dayWidth)}px`
      return element
    },
    updateRow(element, row, index) {
      element.setAttribute('aria-rowindex', String(index + 2))
      element.setAttribute('aria-posinset', String(index + 1))
      element.setAttribute(
        'aria-setsize',
        String(rowWindow?.rows.length ?? count),
      )
      element.tabIndex = row.id === activeId ? 0 : -1
    },
    afterRender: () => {
      drawConnectors()
    },
  })

  function focusRow(id) {
    activeId = id
    rowWindow.setPinned(id)
    rowWindow.reveal(id)
    rowWindow.render()
    rowWindow.elementFor(id)?.focus({ preventScroll: true })
  }

  viewport.addEventListener('keydown', (event) => {
    const rowElement = event.target.closest?.('[data-row-id]')
    if (!rowElement) return
    const index = rowWindow.indexOf(rowElement.dataset.rowId)
    const last = rowWindow.rows.length - 1
    let target
    if (event.key === 'ArrowDown') target = Math.min(last, index + 1)
    else if (event.key === 'ArrowUp') target = Math.max(0, index - 1)
    else if (event.key === 'Home') target = 0
    else if (event.key === 'End') target = last
    if (target === undefined) return
    event.preventDefault()
    focusRow(rowWindow.rows[target].id)
  })

  viewport.addEventListener('mousedown', (event) => {
    const rowElement = event.target.closest?.('[data-row-id]')
    if (!rowElement) return
    event.preventDefault()
    focusRow(rowElement.dataset.rowId)
  })

  root.querySelector('[data-action="insert"]').addEventListener('click', () => {
    const at = rowWindow.indexOf('build')
    const extra = [1, 3, 2, 4, 1].map((lines) => {
      inserted += 1
      return {
        id: `new-${String(inserted)}`,
        title: `New ${String(inserted)} ${label(inserted, lines)}`,
        start: 10 + inserted * 4,
        days: 3,
      }
    })
    const next = [...rowWindow.rows]
    next.splice(at, 0, ...extra)
    window.lastInsert = rowWindow.replaceRows(next)
  })

  rowWindow.setPinned(activeId)
  rowWindow.render()
  return {
    /** Changes the Task column's width, which wraps every label again. */
    resizeTitles(width) {
      viewport.style.setProperty('--title-width', `${String(width)}px`)
      rowWindow.resized()
    },
    rowWindow,
    describe: { count, estimate: 32, overscan: 5, dayWidth },
    placeRow: (id, offset) => {
      rowWindow.placeRow(id, offset)
    },
  }
}
