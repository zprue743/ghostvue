// One for the page, like the pointer. Only event handlers use it.
let lastX: number | undefined
let lastY: number | undefined

/** Whether the pointer is somewhere else than at the last call. */
export function movedPointer({ clientX, clientY }: PointerEvent): boolean {
  const moved = clientX !== lastX || clientY !== lastY
  lastX = clientX
  lastY = clientY
  return moved
}
