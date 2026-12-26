import { defineComponent, ref, type PropType } from 'vue'

import {
  GhostNavigationShell as GhostUnstyledNavigationShell,
  type GhostNavigationShellBreakpoint,
  type GhostNavigationShellExposed,
  type GhostNavigationShellLayout,
  type GhostNavigationShellMessages,
  type GhostNavigationShellSlotProps,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

const GhostNavigationShellComponent = defineComponent({
  name: 'GhostNavigationShell',
  inheritAttrs: false,
  props: {
    open: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    defaultOpen: {
      type: Boolean,
      default: false,
    },
    breakpoint: {
      type: String as PropType<GhostNavigationShellBreakpoint>,
      default: 'md',
    },
    closeOnNavigate: {
      type: Boolean,
      default: true,
    },
    messages: {
      type: Object as PropType<
        Partial<GhostNavigationShellMessages> | undefined
      >,
      default: undefined,
    },
  },
  emits: {
    'update:open': (open: boolean) => typeof open === 'boolean',
  },
  setup(props, { emit, slots, expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostNavigationShellExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
      blur() {
        inner.value?.blur()
      },
    } satisfies GhostNavigationShellExposed)

    return () =>
      themedScope(
        GhostUnstyledNavigationShell,
        {
          ref: inner,
          open: props.open,
          defaultOpen: props.defaultOpen,
          breakpoint: props.breakpoint,
          closeOnNavigate: props.closeOnNavigate,
          messages: props.messages,
          'onUpdate:open': (next: boolean) => {
            emit('update:open', next)
          },
        },
        slots,
      )
  },
})

/**
 * Themed {@link GhostNavigationShell} root wrapper.
 * Importing it loads the default stylesheet, whose media queries pick the
 * layout before the shell mounts; behavior stays on the unstyled component.
 */
export const GhostNavigationShell =
  GhostNavigationShellComponent as GhostThemedComponent<
    typeof GhostNavigationShellComponent,
    typeof GhostUnstyledNavigationShell
  >

export type {
  GhostNavigationShellBreakpoint,
  GhostNavigationShellExposed,
  GhostNavigationShellLayout,
  GhostNavigationShellMessages,
  GhostNavigationShellSlotProps,
}
