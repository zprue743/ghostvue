import { onUnmounted } from 'vue'

import type { GhostFieldContext } from './ghost-field'

export interface FieldPartCount {
  label: number
  description: number
  error: number
}

const counts = new WeakMap<GhostFieldContext, FieldPartCount>()

/** How many of each part a field contains, for its development warnings. */
export function getFieldPartCount(context: GhostFieldContext): FieldPartCount {
  let count = counts.get(context)
  if (!count) {
    count = { label: 0, description: 0, error: 0 }
    counts.set(context, count)
  }
  return count
}

/** Called in the setup of a part, in development only. */
export function countFieldPart(
  context: GhostFieldContext,
  part: keyof FieldPartCount,
): void {
  const count = getFieldPartCount(context)
  count[part] += 1
  onUnmounted(() => {
    count[part] -= 1
  })
}
