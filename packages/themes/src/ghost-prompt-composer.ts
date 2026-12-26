import {
  defineComponent,
  h,
  shallowRef,
  type PropType,
  type SlotsType,
} from 'vue'

import {
  GhostPromptComposer as GhostUnstyledPromptComposer,
  type GhostFileUploadRejection,
  type GhostFileUploadValidate,
  type GhostPromptComposerDraft,
  type GhostPromptComposerExposed,
  type GhostPromptComposerMessages,
  type GhostPromptComposerProps,
  type GhostPromptComposerSlotProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostPromptComposerComponent = defineComponent({
  name: 'GhostPromptComposer',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    defaultValue: { type: String, default: '' },
    files: {
      type: Array as PropType<File[] | undefined>,
      default: undefined,
    },
    defaultFiles: { type: Array as PropType<File[]>, default: () => [] },
    attachments: { type: Boolean, default: false },
    accept: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    maxFiles: {
      type: Number as PropType<number | undefined>,
      default: undefined,
    },
    maxFileSize: {
      type: Number as PropType<number | undefined>,
      default: undefined,
    },
    validate: {
      type: Function as PropType<GhostFileUploadValidate | undefined>,
      default: undefined,
    },
    busy: { type: Boolean, default: false },
    submitDisabled: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    messages: {
      type: Object as PropType<Partial<GhostPromptComposerMessages>>,
      default: () => ({}),
    },
  } satisfies Record<keyof GhostPromptComposerProps, unknown>,
  emits: {
    'update:modelValue': (text: string) => typeof text === 'string',
    'update:files': (files: File[]) => Array.isArray(files),
    send: (draft: GhostPromptComposerDraft) => typeof draft.text === 'string',
    stop: () => true,
    reject: (rejections: GhostFileUploadRejection[]) =>
      Array.isArray(rejections),
  },
  slots: Object as SlotsType<{ default: GhostPromptComposerSlotProps }>,
  setup(props, { attrs, emit, expose, slots }) {
    const inner = shallowRef<GhostPromptComposerExposed | null>(null)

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
      openPicker() {
        inner.value?.openPicker()
      },
    } satisfies GhostPromptComposerExposed)

    return () =>
      h(
        GhostUnstyledPromptComposer,
        {
          ...attrs,
          ...props,
          ref: inner,
          'data-themed': '',
          'onUpdate:modelValue': (text: string) => {
            emit('update:modelValue', text)
          },
          'onUpdate:files': (files: File[]) => {
            emit('update:files', files)
          },
          onSend: (draft: GhostPromptComposerDraft) => {
            emit('send', draft)
          },
          onStop: () => {
            emit('stop')
          },
          onReject: (rejections: GhostFileUploadRejection[]) => {
            emit('reject', rejections)
          },
        },
        slots as {
          default?: (slotProps: GhostPromptComposerSlotProps) => unknown
        },
      )
  },
})

/**
 * Themed {@link GhostPromptComposer}: one frame around the parts, which shows
 * the focus ring while the input has focus. Behavior stays on the unstyled
 * primitive.
 */
export const GhostPromptComposer =
  GhostPromptComposerComponent as GhostThemedComponent<
    typeof GhostPromptComposerComponent,
    typeof GhostUnstyledPromptComposer
  >

export type {
  GhostPromptComposerDraft,
  GhostPromptComposerExposed,
  GhostPromptComposerMessages,
  GhostPromptComposerProps,
  GhostPromptComposerSlotProps,
}
