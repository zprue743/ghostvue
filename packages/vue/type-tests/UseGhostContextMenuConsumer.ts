import type { ReferenceElement } from '@floating-ui/dom'
import type { ComputedRef, Ref } from 'vue'
import { expectTypeOf } from 'vitest'

import { useGhostContextMenu, type UseGhostContextMenuReturn } from '../src'

/*
 * Compile-time contract for `useGhostContextMenu`: the exported return type
 * must describe every member the composable returns, including the pointer
 * anchor that a custom context menu needs to position content at the cursor.
 */

expectTypeOf(
  useGhostContextMenu,
).returns.toEqualTypeOf<UseGhostContextMenuReturn>()

expectTypeOf<UseGhostContextMenuReturn['openAtPointer']>().toEqualTypeOf<
  (x: number, y: number) => void
>()
expectTypeOf<UseGhostContextMenuReturn['pointerPosition']>().toEqualTypeOf<
  Ref<{ x: number; y: number }>
>()
expectTypeOf<UseGhostContextMenuReturn['virtualReference']>().toEqualTypeOf<
  ComputedRef<ReferenceElement>
>()
