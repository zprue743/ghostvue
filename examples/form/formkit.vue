<script setup lang="ts">
import type { FormKitFrameworkContext, FormKitNode } from '@formkit/core'
import { defaultConfig, FormKit, FormKitProvider } from '@formkit/vue'
import {
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
  type Component,
  type PropType,
} from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostField,
  GhostInput,
  GhostNumberInput,
  type GhostFieldSlotProps,
} from '@ghostvue/themes'

interface Invitation {
  email: string
  spendingLimit: number | null
}

/**
 * Makes a FormKit input from a GhostVue control with a `v-model`. FormKit owns
 * the value, the rules and the messages. GhostField shows and links them, with
 * its own ids, because those of FormKit can differ between server and browser.
 */
function fromGhost(control: Component) {
  return {
    type: 'input' as const,
    component: defineComponent({
      props: {
        context: {
          type: Object as PropType<FormKitFrameworkContext>,
          required: true,
        },
      },
      setup:
        ({ context }) =>
        () =>
          h(
            GhostField,
            {
              label: context.label,
              description: context.help,
              // Holds only the messages that FormKit wants to show now.
              error: Object.values(context.messages)[0]?.value?.toString(),
              required: context.state.required,
              disabled: Boolean(context['disabled']),
            },
            {
              default: ({ control: field }: GhostFieldSlotProps) =>
                h(control, {
                  ...context.attrs,
                  ...field,
                  name: context.node.name,
                  modelValue: context._value as unknown,
                  'onUpdate:modelValue': (value: unknown) =>
                    context.node.input(value),
                  onBlur: context.handlers.blur,
                }),
            },
          ),
    }),
  }
}

const ghostInput = fromGhost(GhostInput)
const ghostNumberInput = fromGhost(GhostNumberInput)
const config = defaultConfig()

const initialValues = (): Invitation => ({ email: '', spendingLimit: 50 })
const values = ref(initialValues())
const formNode = shallowRef<FormKitNode>()
const status = ref('')
const saving = ref(false)

/** Stands in for the server, which rejects a person who is already a member. */
async function sendInvitation(
  invitation: Invitation,
): Promise<string | undefined> {
  await new Promise((resolve) => setTimeout(resolve, 80))
  return invitation.email === 'taken@example.com'
    ? 'This person is already a member.'
    : undefined
}

async function focusFirstInvalid(node?: FormKitNode): Promise<void> {
  await nextTick()
  const form = document.getElementById(node?.props.id ?? '')
  form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}

async function save(invitation: Invitation, node?: FormKitNode): Promise<void> {
  saving.value = true
  status.value = ''
  const rejection = await sendInvitation(invitation)
  saving.value = false
  if (rejection) {
    // The fields stay editable during a save, so the answer may be about an
    // address that is no longer there.
    if (invitation.email !== values.value.email) return
    node?.setErrors([], { email: rejection })
    await focusFirstInvalid(node)
    return
  }
  status.value = `Invited ${invitation.email}.`
}

/**
 * Returns no promise on purpose. For a promise, FormKit disables every control
 * until it settles, and the control in use would lose the focus.
 */
function submit(invitation: Invitation, node?: FormKitNode): void {
  // Enter in a text field submits again even while the button is loading.
  if (!saving.value) void save(invitation, node)
}

function reset(): void {
  formNode.value?.reset(initialValues())
  status.value = ''
}
</script>

<template>
  <!-- An app that installs FormKit's plugin needs no provider. -->
  <FormKitProvider :config="config">
    <FormKit
      id="formkit-form"
      v-model="values"
      name="formkit-form"
      type="form"
      novalidate
      :actions="false"
      :incomplete-message="false"
      aria-labelledby="formkit-form-title"
      @node="formNode = $event"
      @submit="submit"
      @submit-invalid="focusFirstInvalid"
    >
      <GhostCard class="formkit-form">
        <template #header>
          <h2 id="formkit-form-title" class="formkit-form__title">
            Invite a teammate
          </h2>
        </template>

        <div class="formkit-form__fields">
          <FormKit
            :type="ghostInput"
            name="email"
            label="Email"
            help="Try taken@example.com for an answer from the server."
            validation="required|email"
            validation-visibility="submit"
            autocomplete="off"
          />
          <FormKit
            :type="ghostNumberInput"
            name="spendingLimit"
            label="Monthly spending limit"
            validation="required|max:500"
            validation-visibility="submit"
            :min="0"
          />
        </div>

        <template #footer>
          <div class="formkit-form__actions">
            <p class="formkit-form__status" role="status">{{ status }}</p>
            <GhostButton
              type="button"
              variant="ghost"
              tone="neutral"
              :disabled="saving"
              @click="reset"
            >
              Reset
            </GhostButton>
            <GhostButton type="submit" :loading="saving"> Invite </GhostButton>
          </div>
        </template>
      </GhostCard>
    </FormKit>
  </FormKitProvider>
</template>

<style scoped>
.formkit-form {
  max-inline-size: 30rem;
}

.formkit-form__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.formkit-form__fields {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
}

.formkit-form__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}

.formkit-form__status {
  color: var(--ghost-text-muted);
  flex: 1 1 auto;
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
