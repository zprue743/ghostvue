import { ref, shallowRef } from 'vue'

import {
  useGhostHotkeys,
  type GhostHotkey,
  type GhostKbdProps,
  type UseGhostHotkeysOptions,
} from '../src'

const save: GhostHotkey = {
  keys: ['mod', 's'],
  handler: (event) => {
    event.stopPropagation()
  },
  allowInEditable: true,
  disabled: () => false,
}

// The same value can be shown and registered.
const shown = save.keys satisfies GhostKbdProps['keys']

const options: UseGhostHotkeysOptions = {
  within: shallowRef<HTMLElement | null>(null),
  disabled: ref(false),
}

useGhostHotkeys([save, { keys: '?', handler: () => undefined }], options)
useGhostHotkeys(() => [save])
useGhostHotkeys([save] as const)

// @ts-expect-error a shortcut needs a handler
useGhostHotkeys([{ keys: shown }])
