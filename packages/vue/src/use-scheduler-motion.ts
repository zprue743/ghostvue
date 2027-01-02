import type { SchedulerEvent } from '@ghostvue/core/scheduler'
import { nextTick, onBeforeUnmount, watch, type Ref } from 'vue'

import { fadeIn, leaveBehind, readMotion } from './chart-motion'
import type { SchedulerContext } from './scheduler-context'

/*
 * What moves in every view of the scheduler: events and rows glide from where they
 * are on the screen to their new place, and another view or `range` cross-fades.
 */

/** What has a place of its own. An event comes after the row or day that it is in. */
const MOVING = '[data-part="resource-row"],[data-part="day"],[data-event-id]'

type Rows = readonly { readonly id: unknown }[]
type Shift = readonly [x: number, y: number]
const NOWHERE: Shift = [0, 0]

const clamp = (value: number, from: number, to: number) =>
  Math.max(from, Math.min(to, value))

/** Fades in what comes, and out what was there. */
export function crossFade(
  view: HTMLElement,
  parent: Element | null,
  findParts: () => HTMLElement[],
  isCopied = true,
): void {
  const fade = readMotion(view)?.fade
  if (!fade) return
  const leave = leaveBehind(findParts(), fade, isCopied)
  void nextTick(() => {
    fadeIn(findParts(), fade)
    leave(parent)
  })
}

export function useSchedulerMotion<TEvent extends SchedulerEvent>(
  { layout, props, dragActive }: SchedulerContext<TEvent>,
  surface: Readonly<Ref<HTMLElement | null>>,
  /** They move up and down, and change no place in time. */
  getRows: () => Rows = () => [],
): void {
  let running: Animation[] = []

  /** Notes where things are. The function that comes back moves them from there. */
  function glide(
    view: HTMLElement,
    isTimeKept: boolean,
    rows: Rows,
    oldRows: Rows,
  ) {
    const motion = readMotion(view)
    if (!motion) return
    const frame = view.getBoundingClientRect()

    /* What moves, each with a name. An event has a block in each of its days. */
    const findPlaces = (current: Rows) => {
      const places = new Map<
        string,
        { element: HTMLElement; box: DOMRect; isEvent: boolean }
      >()
      for (const element of view.querySelectorAll<HTMLElement>(MOVING)) {
        const { eventId, day } = element.dataset
        const isEvent = eventId !== undefined
        let name = `${String(isEvent)} ${String(
          eventId ??
            day ??
            current[Number(element.getAttribute('aria-rowindex')) - 1]?.id,
        )}`
        while (places.has(name)) name += ' '
        places.set(name, {
          element,
          box: element.getBoundingClientRect(),
          isEvent,
        })
      }
      return places
    }

    /* From far away something starts at the edge of the view. */
    const startOf = ({ left, top, width, height }: DOMRect): Shift => [
      clamp(left, frame.left - width, frame.right),
      clamp(top, frame.top - height, frame.bottom),
    ]
    const isSeen = (box: DOMRect) => {
      const [left, top] = startOf(box)
      return left === box.left && top === box.top
    }

    const before = findPlaces(oldRows)
    const leave = leaveBehind(
      [...before.values()].flatMap(({ element, box, isEvent }) =>
        !isEvent && isSeen(box) ? element : [],
      ),
      motion.fade,
    )
    return () => {
      for (const animation of running) animation.cancel()
      running = []
      // All of the reading comes before the first movement.
      const after = findPlaces(rows)
      leave(view.firstElementChild)
      const shifts = new Map<Element | null | undefined, Shift>()
      let last = NOWHERE
      for (const [name, { element, box, isEvent }] of after) {
        const old = before.get(name)?.box
        const around =
          shifts.get(element.parentElement?.closest(MOVING)) ?? NOWHERE
        // A row that the view had not mounted comes with the one before it.
        let shift = isEvent ? around : last
        // Under the pointer it stays, also while its row moves.
        const isHeld = element.dataset['state'] === 'previewing'
        if (isHeld) shift = NOWHERE
        else if (old) {
          const [left, top] = startOf(old)
          shift = [isTimeKept ? 0 : left - box.left, top - box.top]
        }
        if (!isEvent) shifts.set(element, (last = shift))
        if (!isSeen(box) && !(old && isSeen(old))) continue
        const x = Math.round(shift[0] - around[0])
        const y = Math.round(shift[1] - around[1])
        const frames: PropertyIndexedKeyframes =
          x || y
            ? { translate: [`${String(x)}px ${String(y)}px`, '0px 0px'] }
            : {}
        // An item of the agenda is as high as its text.
        if (
          old &&
          isEvent &&
          !isHeld &&
          !isTimeKept &&
          element.localName !== 'li'
        )
          for (const side of ['width', 'height'] as const)
            if (Math.abs(old[side] - box[side]) > 1)
              frames[side] = [old, box].map((size) => `${String(size[side])}px`)
        if (Object.keys(frames).length)
          running.push(
            element.animate(frames, {
              // Its timing has to be that of the row.
              ...(isEvent && !isHeld ? motion.item : motion.row),
              composite: isHeld ? 'add' : 'replace',
            }),
          )
      }
    }
  }

  /** The view and what is above it make room for what comes. */
  function changeView(isCopied: boolean) {
    const { value: view } = surface
    const parent = view?.parentElement
    if (!parent) return
    crossFade(
      view,
      parent,
      () =>
        ([...parent.children] as HTMLElement[]).filter(
          ({ dataset, inert }) =>
            !inert &&
            /^(?:timeline|agenda|head|all-day-list)$/.test(
              dataset['part'] ?? '',
            ),
        ),
      isCopied,
    )
  }

  watch(
    () =>
      [
        `${props.range.start.toString()} ${props.range.end.toString()}`,
        layout.value,
        dragActive(),
        getRows(),
      ] as const,
    ([range, times, drags, rows], [oldRange, oldTimes, dragged, oldRows]) => {
      if (range !== oldRange) {
        changeView(true)
        return
      }
      const { value: view } = surface
      const play =
        view &&
        glide(view, times === oldTimes && drags === dragged, rows, oldRows)
      // After the focus and the scroll position are right.
      if (play) void nextTick(play)
    },
  )

  onBeforeUnmount(() => {
    changeView(false)
  })
}
