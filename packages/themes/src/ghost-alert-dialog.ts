import {
  defineComponent,
  h,
  useAttrs,
  type PropType,
  type SlotsType,
} from 'vue'

import {
  GhostAlertDialog as GhostUnstyledAlertDialog,
  type GhostAlertDialogMessages,
  type GhostPortalTarget,
} from '@ghostvue/vue'

import type { GhostButtonTone } from './ghost-button'
import type { GhostThemedComponent } from './themed-component'

const GhostAlertDialogComponent = defineComponent({
  name: 'GhostAlertDialog',
  inheritAttrs: false,
  props: {
    open: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    defaultOpen: { type: Boolean, default: false },
    title: { type: String, required: true },
    description: { type: String, required: true },
    confirmLabel: { type: String, required: true },
    action: { type: Function as PropType<() => unknown>, required: true },
    confirmDisabled: { type: Boolean, default: false },
    returnFocus: {
      type: Function as PropType<(() => HTMLElement | null) | undefined>,
      default: undefined,
    },
    portalTo: {
      // Unset must reach the headless part, so a config provider can apply.
      type: [String, Object, null] as PropType<GhostPortalTarget | undefined>,
      default: undefined,
    },
    messages: {
      type: Object as PropType<Partial<GhostAlertDialogMessages>>,
      default: () => ({}),
    },
    tone: { type: String as PropType<GhostButtonTone>, default: 'danger' },
  },
  emits: {
    'update:open': (open: boolean) => typeof open === 'boolean',
    cancel: () => true,
  },
  slots: Object as SlotsType<{
    trigger: { open: boolean }
    default: { pending: boolean }
  }>,
  setup(props, { emit, slots }) {
    const attrs = useAttrs()

    return () => {
      const { tone, ...dialogProps } = props
      return h(
        GhostUnstyledAlertDialog,
        {
          ...attrs,
          ...dialogProps,
          // The surface is its own recipe scope, so the buttons in it are
          // themed wherever the portal places them.
          class: ['ghost-themed-scope', attrs.class],
          'data-themed': '',
          'data-tone': tone === 'danger' ? undefined : tone,
          'onUpdate:open': (open: boolean) => {
            emit('update:open', open)
          },
          onCancel: () => {
            emit('cancel')
          },
        },
        slots,
      )
    }
  },
})

/**
 * Themed alert dialog: the headless `GhostAlertDialog` on the dialog's surface,
 * with the look of the themed `GhostButton` on both buttons.
 */
export const GhostAlertDialog =
  GhostAlertDialogComponent as GhostThemedComponent<
    typeof GhostAlertDialogComponent,
    typeof GhostUnstyledAlertDialog
  >

export type { GhostAlertDialogMessages }
