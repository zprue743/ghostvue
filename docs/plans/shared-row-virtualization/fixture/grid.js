/* global document, window */

/*
 * DataGrid prototype with windowed rows (shared row virtualization note,
 * "DataGrid fixed-height trace"). It follows the approved GhostDataGrid
 * navigation contract only as far as the trace needs: a named `grid`, one page
 * Tab stop through a roving `tabindex`, focus on the real cell element, and
 * ArrowUp / ArrowDown / ArrowLeft / ArrowRight / Ctrl+End that reveal their
 * target. Editing, Page Up / Page Down and Home / End are out of scope for the
 * prototype. `update()` stands for a change from the application: it removes
 * or filters rows and recovers the active cell.
 *
 * Pin policy (the main difference from the DataTable): the pinned row is the
 * ACTIVE row, not the row that holds DOM focus. A roving-tabindex grid has
 * exactly one Tab stop, the active cell; if its row unmounted while focus was
 * outside the grid, the grid would have no stop in the DOM and Tab would skip
 * it. Pinning the active row keeps the stop, and the window math is unchanged.
 */

import { createRowWindow } from './row-window.js'

const columns = ['task', 'owner', 'estimate']
const owners = ['Ada', 'Bo', 'Cy', 'Di']

export function mountGrid(root, params) {
  const count = Number(params.get('rows') ?? 1000)
  const rowHeight = 32
  const rows = Array.from({ length: count }, (_, index) => ({
    id: `row-${String(index + 1)}`,
    task: `Task ${String(index + 1)}`,
    owner: owners[index % owners.length],
    estimate: String((index * 7) % 13),
  }))
  let inserted = 0

  root.innerHTML = `
    <button type="button" data-action="insert">Insert 3 rows above row 21</button>
    <div role="grid" aria-label="Estimates" class="grid">
      <div role="rowgroup" class="grid-head">
        <div role="row" aria-rowindex="1" class="grid-row">
          <div role="columnheader">Task</div>
          <div role="columnheader">Owner</div>
          <div role="columnheader">Estimate</div>
        </div>
      </div>
      <div role="rowgroup" class="viewport" data-viewport>
        <div class="content"></div>
      </div>
    </div>
    <button type="button">After the grid</button>
  `
  const grid = root.querySelector('[role="grid"]')
  const viewport = root.querySelector('[data-viewport]')
  const content = root.querySelector('.content')
  const active = { rowId: rows[0].id, colId: 'task' }

  const rowWindow = createRowWindow({
    viewport,
    content,
    rows,
    mode: 'fixed',
    rowHeight,
    overscan: 5,
    windowed: params.get('window') !== 'off',
    anchorOnInsert: params.get('anchor') !== 'off',
    // aria-rowcount follows the current row model (header row included), so
    // an insertion never leaves a mounted row's aria-rowindex above it.
    afterRender() {
      grid.setAttribute('aria-rowcount', String(rowWindow.rows.length + 1))
    },
    renderRow(row) {
      const element = document.createElement('div')
      element.setAttribute('role', 'row')
      element.className = 'grid-row'
      for (const colId of columns) {
        const cell = document.createElement('div')
        cell.setAttribute('role', colId === 'task' ? 'rowheader' : 'gridcell')
        cell.dataset.colId = colId
        cell.textContent = row[colId]
        element.append(cell)
      }
      return element
    },
    updateRow(element, row, index) {
      element.setAttribute('aria-rowindex', String(index + 2))
      for (const cell of element.children) {
        const isActive =
          row.id === active.rowId && cell.dataset.colId === active.colId
        cell.tabIndex = isActive ? 0 : -1
      }
    },
  })

  function cellFor(rowId, colId) {
    return rowWindow
      .elementFor(rowId)
      ?.querySelector(`[data-col-id="${colId}"]`)
  }

  function activate(rowId, colId) {
    active.rowId = rowId
    active.colId = colId
    rowWindow.setPinned(rowId)
    rowWindow.reveal(rowId)
    rowWindow.render()
    // preventScroll: reveal already scrolled the minimum distance; a second,
    // browser-chosen scroll would make the offset depend on the engine.
    cellFor(rowId, colId)?.focus({ preventScroll: true })
  }

  grid.addEventListener('keydown', (event) => {
    const cell = event.target.closest?.('[data-col-id]')
    const rowElement = cell?.closest('[data-row-id]')
    if (!cell || !rowElement) return
    const index = rowWindow.indexOf(rowElement.dataset.rowId)
    const col = columns.indexOf(cell.dataset.colId)
    const last = rowWindow.rows.length - 1
    let target
    if (event.key === 'ArrowDown') target = [Math.min(last, index + 1), col]
    else if (event.key === 'ArrowUp') target = [Math.max(0, index - 1), col]
    else if (event.key === 'ArrowRight')
      target = [index, Math.min(columns.length - 1, col + 1)]
    else if (event.key === 'ArrowLeft') target = [index, Math.max(0, col - 1)]
    else if (event.key === 'End' && event.ctrlKey)
      target = [last, columns.length - 1]
    if (!target) return
    event.preventDefault()
    activate(rowWindow.rows[target[0]].id, columns[target[1]])
  })

  grid.addEventListener('mousedown', (event) => {
    const cell = event.target.closest?.('[data-col-id]')
    const rowElement = cell?.closest('[data-row-id]')
    if (!cell || !rowElement) return
    event.preventDefault()
    activate(rowElement.dataset.rowId, cell.dataset.colId)
  })

  root.querySelector('[data-action="insert"]').addEventListener('click', () => {
    const at = 20
    const extra = Array.from({ length: 3 }, () => {
      inserted += 1
      return {
        id: `inserted-${String(inserted)}`,
        task: `Inserted ${String(inserted)}`,
        owner: 'Ada',
        estimate: '1',
      }
    })
    const next = [...rowWindow.rows]
    next.splice(at, 0, ...extra)
    window.lastInsert = rowWindow.replaceRows(next)
  })

  /*
   * Active-item recovery: the next surviving row in the old order, else the
   * previous one, else the first new row, else the empty grid. Focus moves only when the removed row
   * held it, and the viewport moves only when the removed row was visible.
   * `?recover=off` leaves recovery out for the control run.
   */
  function update(nextRows) {
    const before = rowWindow.rows
    const oldIndex = rowWindow.indexOf(active.rowId)
    const { visibleStart, visibleEnd } = rowWindow.window
    const wasVisible = oldIndex >= visibleStart && oldIndex < visibleEnd
    const nextIds = new Set(nextRows.map((row) => row.id))
    const removed = !nextIds.has(active.rowId)
    const hadFocus = grid.contains(document.activeElement)
    if (removed && params.get('recover') !== 'off') {
      const next =
        before.slice(oldIndex + 1).find((row) => nextIds.has(row.id)) ??
        before.slice(0, oldIndex).findLast((row) => nextIds.has(row.id)) ??
        nextRows[0]
      active.rowId = next?.id
      rowWindow.setPinned(next?.id)
    }
    rowWindow.replaceRows(nextRows)
    grid.tabIndex = nextRows.length === 0 ? 0 : -1
    if (!removed || !hadFocus) return
    if (nextRows.length === 0) {
      grid.focus({ preventScroll: true })
      return
    }
    if (active.rowId === undefined) return
    if (wasVisible) rowWindow.reveal(active.rowId)
    cellFor(active.rowId, active.colId)?.focus({ preventScroll: true })
  }

  rowWindow.setPinned(active.rowId)
  rowWindow.render()
  return {
    removeRows(ids) {
      update(rowWindow.rows.filter((row) => !ids.includes(row.id)))
    },
    filterByOwner(owner) {
      update(rowWindow.rows.filter((row) => row.owner === owner))
    },
    replaceAll(count) {
      update(
        Array.from({ length: count }, (_, index) => ({
          id: `page-${String(index + 1)}`,
          task: `Page ${String(index + 1)}`,
          owner: owners[index % owners.length],
          estimate: '1',
        })),
      )
    },
    resizeViewport(height) {
      viewport.style.blockSize = `${String(height)}px`
      rowWindow.resized()
    },
    rowWindow,
    describe: { count, rowHeight, overscan: 5 },
    scrollToOffset(top) {
      viewport.scrollTop = top
      rowWindow.render()
    },
    placeRow: (id, offset) => {
      rowWindow.placeRow(id, offset)
    },
  }
}
