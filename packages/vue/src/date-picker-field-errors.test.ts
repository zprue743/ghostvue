import { CalendarDate } from '@internationalized/date'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  defineComponent,
  h,
  nextTick,
  shallowReactive,
  shallowRef,
  type Ref,
  type VNodeChild,
} from 'vue'

import type {
  GhostDatePickerPart,
  GhostDatePickerRange,
  GhostDatePickerValue,
} from './ghost-date-picker'
import type {
  GhostFieldControlSlotProps,
  GhostFieldSlotProps,
} from './ghost-field'
import type {
  GhostFormExposed,
  GhostFormInvalidPayload,
  StandardSchemaV1,
} from './ghost-form'
import GhostDatePicker from './GhostDatePicker.vue'
import GhostDatePickerContent from './GhostDatePickerContent.vue'
import GhostDatePickerInput from './GhostDatePickerInput.vue'
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostForm from './GhostForm.vue'

/*
 * Field and form error flow (date picker spec amendment FE1–FE4), with the
 * max-stay example: a range picker whose `validateRange` caps stays at 14
 * nights, inside fields named `checkIn` and `checkOut`.
 */

const attached: VueWrapper[] = []

afterEach(() => {
  for (const wrapper of attached.splice(0)) {
    wrapper.unmount()
  }
  document.body.innerHTML = ''
})

const d = (year: number, month: number, day: number) =>
  new CalendarDate(year, month, day)

const MAX_STAY = 'Stays are limited to 14 nights'
const CHECK_IN_MESSAGE = 'Choose a check-in date'

function validateStay(range: GhostDatePickerRange): string | null {
  return range.end.compare(range.start) > 14 ? MAX_STAY : null
}

interface StayValues {
  checkIn: CalendarDate | null
  checkOut: CalendarDate | null
}

function staySchema(
  delay?: () => Promise<void>,
): StandardSchemaV1<StayValues, StayValues> {
  const check = (raw: unknown): StandardSchemaV1.Result<StayValues> => {
    const values = raw as StayValues
    const issues: StandardSchemaV1.Issue[] = []
    if (!values.checkIn) {
      issues.push({ message: CHECK_IN_MESSAGE, path: ['checkIn'] })
    }
    return issues.length > 0 ? { issues } : { value: values }
  }
  return {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate: delay
        ? async (raw) => {
            await delay()
            return check(raw)
          }
        : check,
    },
  }
}

type Layout =
  /** `checkIn` holds start, `checkOut` holds end. */
  | 'two-fields'
  /** One `stay` field holds both inputs. */
  | 'shared-field'
  /** Only the end input is inside a field (`checkOut`). */
  | 'end-only'
  /** Single-date picker inside `checkIn`. */
  | 'single'

interface StayOptions {
  layout?: Layout
  /** Wrap in `GhostForm` (default) or render the fields bare. */
  form?: boolean
  schema?: StandardSchemaV1<StayValues, StayValues>
  values?: StayValues
  pickerProps?: Record<string, unknown>
  fieldProps?: Ref<Record<string, unknown>>
  /** Render `GhostFieldError` (default true). */
  errorPart?: Ref<boolean>
  /** Custom `GhostFieldError` slot content (default: the message). */
  errorSlot?: () => VNodeChild
  showStart?: Ref<boolean>
  checkInName?: Ref<string | undefined>
  onSubmit?: () => void
  onInvalid?: (payload: GhostFormInvalidPayload<unknown>) => void
}

function mountStay(options: StayOptions = {}) {
  const layout = options.layout ?? 'two-fields'
  const values = shallowReactive<StayValues>(
    options.values ?? { checkIn: null, checkOut: null },
  )
  const formRef = shallowRef<GhostFormExposed | null>(null)
  const fieldSlots: Partial<Record<string, GhostFieldSlotProps>> = {}

  function modelValue(): GhostDatePickerValue {
    if (layout === 'single') {
      return values.checkIn
    }
    return values.checkIn && values.checkOut
      ? { start: values.checkIn, end: values.checkOut }
      : null
  }

  function onModel(next: GhostDatePickerValue): void {
    if (next === null) {
      values.checkIn = null
      values.checkOut = null
    } else if ('start' in next) {
      values.checkIn = next.start
      values.checkOut = next.end
    } else {
      values.checkIn = next
    }
  }

  function input(part: GhostDatePickerPart, bindings = {}) {
    return h(GhostDatePickerInput, {
      ...bindings,
      part,
      'aria-label': part === 'end' ? 'Check-out' : 'Check-in',
    })
  }

  function field(
    name: string | undefined,
    key: string,
    parts: GhostDatePickerPart[],
  ) {
    return h(
      GhostField,
      {
        key,
        name,
        'data-testid': key,
        ...options.fieldProps?.value,
      },
      {
        default: (slot: GhostFieldSlotProps) => {
          fieldSlots[key] = slot
          return [
            h(GhostFieldControl, null, {
              default: (bindings: GhostFieldControlSlotProps) =>
                parts.map((part) => input(part, bindings)),
            }),
            options.errorPart?.value === false
              ? null
              : h(
                  GhostFieldError,
                  null,
                  options.errorSlot
                    ? { default: options.errorSlot }
                    : undefined,
                ),
          ]
        },
      },
    )
  }

  function pickerChildren(): VNodeChild[] {
    const checkInName = options.checkInName
      ? options.checkInName.value
      : 'checkIn'
    switch (layout) {
      case 'single':
        return [field(checkInName, 'checkIn', ['single'])]
      case 'shared-field':
        return [field('checkIn', 'stay', ['start', 'end'])]
      case 'end-only':
        return [input('start'), field('checkOut', 'checkOut', ['end'])]
      case 'two-fields':
        return [
          options.showStart?.value === false
            ? null
            : field(checkInName, 'checkIn', ['start']),
          field('checkOut', 'checkOut', ['end']),
        ]
    }
  }

  const picker = () =>
    h(
      GhostDatePicker,
      {
        selectionMode: layout === 'single' ? 'single' : 'range',
        today: d(2026, 11, 17),
        validateRange: validateStay,
        modelValue: modelValue(),
        'onUpdate:modelValue': onModel,
        ...options.pickerProps,
      },
      {
        default: () => [
          ...pickerChildren(),
          h(GhostDatePickerTrigger),
          h(GhostDatePickerContent),
        ],
      },
    )

  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          options.form === false
            ? h('div', [picker()])
            : h(
                GhostForm,
                {
                  ref: formRef,
                  schema: options.schema ?? staySchema(),
                  values,
                  onSubmit: () => {
                    options.onSubmit?.()
                  },
                  onInvalid: (payload) => {
                    options.onInvalid?.(payload)
                  },
                },
                { default: picker },
              )
      },
    }),
    { attachTo: document.body },
  )
  attached.push(wrapper)

  const inputOf = (label: string) =>
    document.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)
  return {
    wrapper,
    values,
    fieldSlots,
    form: () => {
      if (!formRef.value) throw new Error('form not mounted')
      return formRef.value
    },
    start: () => inputOf('Check-in'),
    end: () => inputOf('Check-out'),
    field: (key: string) =>
      document.querySelector<HTMLElement>(`[data-testid="${key}"]`),
    fieldError: (key: string) =>
      document.querySelector<HTMLElement>(
        `[data-testid="${key}"] [data-part="error"]`,
      ),
  }
}

async function settle() {
  await flushPromises()
  await nextTick()
  await flushPromises()
}

async function type(input: HTMLInputElement | null, text: string) {
  if (!input) throw new Error('missing input')
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}

/** Types a range and moves focus out of the pair (a commit attempt). */
async function typeRange(
  stay: ReturnType<typeof mountStay>,
  start: string,
  end: string,
) {
  await type(stay.start(), start)
  await type(stay.end(), end)
  stay.end()?.dispatchEvent(new FocusEvent('blur'))
  await settle()
}

const alerts = () =>
  [...document.querySelectorAll('[role="alert"]')].filter(
    (element) => element.textContent.trim().length > 0,
  )

function describedIds(input: HTMLInputElement | null): string[] {
  return (input?.getAttribute('aria-describedby') ?? '').split(/\s+/)
}

function pickerDescription(part: 'start' | 'end' | 'single') {
  const index = part === 'end' ? 1 : 0
  return document.querySelectorAll<HTMLElement>(
    '[data-part="error-description"]',
  )[index]
}

describe('date picker errors in GhostField (FE1 routing, FE2 one message)', () => {
  it('shows a rejected range in the start field instead of the empty-value message', async () => {
    const stay = mountStay()
    await typeRange(stay, '2026-11-20', '2026-12-10')

    expect(stay.fieldError('checkIn')?.textContent).toBe(MAX_STAY)
    expect(stay.field('checkIn')?.getAttribute('data-state')).toBe('invalid')
    expect(stay.start()?.getAttribute('aria-invalid')).toBe('true')
    // Range-scoped errors go to the start field only.
    expect(stay.fieldError('checkOut')?.hasAttribute('hidden')).toBe(true)
    expect(stay.field('checkOut')?.hasAttribute('data-state')).toBe(false)
    expect(alerts().map((alert) => alert.textContent)).toEqual([MAX_STAY])

    // Submitting keeps the picker's reason, not the schema's message.
    await stay.form().submit()
    await settle()
    expect(stay.fieldError('checkIn')?.textContent).toBe(MAX_STAY)
    expect(document.body.textContent).not.toContain(CHECK_IN_MESSAGE)
    expect(alerts()).toHaveLength(1)
  })

  it('links the field error instead of the picker description, and keeps it on the end input', async () => {
    const stay = mountStay()
    await typeRange(stay, '2026-11-20', '2026-12-10')

    const fieldErrorId = stay.fieldError('checkIn')?.id ?? ''
    const startDescription = pickerDescription('start')
    const endDescription = pickerDescription('end')
    expect(describedIds(stay.start())).toContain(fieldErrorId)
    expect(describedIds(stay.start())).not.toContain(startDescription?.id)
    expect(startDescription?.textContent).toBe('')
    // The end input still explains the range problem without a live region.
    expect(describedIds(stay.end())).toContain(endDescription?.id)
    expect(endDescription?.textContent).toBe(MAX_STAY)
    expect(endDescription?.getAttribute('role')).toBeNull()
  })

  it('routes endpoint errors to the field holding that input', async () => {
    const stay = mountStay()
    await type(stay.start(), '2026-11-20')
    await type(stay.end(), 'soon')
    stay.end()?.dispatchEvent(new FocusEvent('blur'))
    await settle()

    expect(stay.fieldError('checkOut')?.textContent).toBe(
      'Enter a valid date (YYYY-MM-DD)',
    )
    expect(stay.fieldError('checkIn')?.hasAttribute('hidden')).toBe(true)
    expect(stay.end()?.getAttribute('aria-invalid')).toBe('true')
  })

  it('sends every error once to a field that holds both inputs', async () => {
    const stay = mountStay({ layout: 'shared-field' })
    await typeRange(stay, '2026-11-20', '2026-12-10')

    expect(stay.fieldSlots['stay']?.errors).toEqual([MAX_STAY])
    expect(alerts()).toHaveLength(1)
    // Both inputs rely on the field's error, so neither links the picker's.
    expect(describedIds(stay.end())).not.toContain(pickerDescription('end')?.id)
    expect(describedIds(stay.start())).not.toContain(
      pickerDescription('start')?.id,
    )
  })

  it('sends range errors to the end field when the start input is not bridged', async () => {
    const stay = mountStay({ layout: 'end-only' })
    await typeRange(stay, '2026-11-20', '2026-12-10')

    expect(stay.fieldError('checkOut')?.textContent).toBe(MAX_STAY)
    // The unbridged start input keeps the picker's own description.
    expect(describedIds(stay.start())).toContain(pickerDescription('start')?.id)
  })

  it('routes single-mode errors and clears them on a valid commit', async () => {
    const stay = mountStay({
      layout: 'single',
      pickerProps: { minValue: d(2026, 11, 17) },
    })
    await type(stay.start(), '2026-11-01')
    stay.start()?.dispatchEvent(new FocusEvent('blur'))
    await settle()
    expect(stay.fieldError('checkIn')?.textContent).toBe(
      'Choose a date on or after 2026-11-17',
    )

    await type(stay.start(), '2026-11-20')
    stay.start()?.dispatchEvent(new FocusEvent('blur'))
    await settle()
    expect(stay.values.checkIn?.toString()).toBe('2026-11-20')
    expect(stay.fieldError('checkIn')?.hasAttribute('hidden')).toBe(true)
    expect(stay.field('checkIn')?.hasAttribute('data-state')).toBe(false)
  })

  it('returns the form message after Escape restores the committed text', async () => {
    const stay = mountStay()
    await stay.form().submit()
    await settle()
    expect(stay.fieldError('checkIn')?.textContent).toBe(CHECK_IN_MESSAGE)

    await typeRange(stay, '2026-11-20', '2026-12-10')
    expect(stay.fieldError('checkIn')?.textContent).toBe(MAX_STAY)

    stay
      .start()
      ?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      )
    await settle()
    expect(stay.start()?.value).toBe('')
    expect(stay.fieldError('checkIn')?.textContent).toBe(CHECK_IN_MESSAGE)
  })

  it('lets form messages win over value-state picker errors', async () => {
    const stay = mountStay({ pickerProps: { required: true } })
    await stay.form().submit()
    await settle()
    // `required` is revealed by the submit attempt, but the schema owns the
    // copy for an empty value.
    expect(stay.fieldError('checkIn')?.textContent).toBe(CHECK_IN_MESSAGE)
    expect(alerts().map((alert) => alert.textContent)).toEqual([
      CHECK_IN_MESSAGE,
    ])
    expect(stay.fieldSlots['checkIn']?.errors).toEqual([CHECK_IN_MESSAGE])
  })

  it('shows value-state picker errors when the form has no message', async () => {
    const stay = mountStay({
      pickerProps: { required: true },
      schema: {
        '~standard': {
          version: 1,
          vendor: 'test',
          validate: (value) => ({ value: value as StayValues }),
        },
      },
    })
    const result = await stay.form().submit()
    await settle()
    expect(stay.fieldError('checkIn')?.textContent).toBe('Enter a date range')
    expect(result).toEqual({
      status: 'invalid',
      issues: [{ message: 'Enter a date range', path: ['checkIn'] }],
    })
  })

  it('does not flow errors from disabled or readonly pickers', async () => {
    for (const flag of ['disabled', 'readonly'] as const) {
      const stay = mountStay({
        pickerProps: { [flag]: true, invalid: true },
        schema: {
          '~standard': {
            version: 1,
            vendor: 'test',
            validate: (value) => ({ value: value as StayValues }),
          },
        },
      })
      await settle()
      expect(stay.field('checkIn')?.getAttribute('data-state')).not.toBe(
        'invalid',
      )
      expect(alerts()).toHaveLength(0)
      expect(await stay.form().submit()).toMatchObject({
        status: 'submitted',
      })
      stay.wrapper.unmount()
      attached.splice(attached.indexOf(stay.wrapper), 1)
      document.body.innerHTML = ''
    }
  })

  it('keeps calendar-only errors inside the dialog', async () => {
    const stay = mountStay()
    document.querySelector<HTMLButtonElement>('[data-part="trigger"]')?.click()
    await settle()
    const cell = (iso: string) =>
      document.querySelector<HTMLElement>(`[data-ghost-calendar-date="${iso}"]`)
    cell('2026-11-01')?.click()
    await settle()
    cell('2026-11-30')?.click()
    await settle()

    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain(
      MAX_STAY,
    )
    expect(stay.field('checkIn')?.hasAttribute('data-state')).toBe(false)
    expect(stay.fieldError('checkIn')?.hasAttribute('hidden')).toBe(true)
  })

  it('honors an explicit invalid override on the field', async () => {
    const fieldProps = shallowRef<Record<string, unknown>>({ invalid: false })
    const onSubmit = vi.fn()
    const stay = mountStay({ fieldProps, onSubmit })
    await typeRange(stay, '2026-11-20', '2026-12-10')

    // `false` hides every message, and the picker keeps its own description.
    expect(stay.fieldError('checkIn')?.hasAttribute('hidden')).toBe(true)
    expect(stay.field('checkIn')?.hasAttribute('data-state')).toBe(false)
    expect(describedIds(stay.start())).toContain(pickerDescription('start')?.id)
    // It does not unblock submit.
    expect(await stay.form().submit()).toMatchObject({ status: 'invalid' })
    expect(onSubmit).not.toHaveBeenCalled()

    fieldProps.value = { invalid: true }
    await settle()
    expect(stay.field('checkIn')?.getAttribute('data-state')).toBe('invalid')
    expect(stay.fieldError('checkIn')?.textContent).toBe(MAX_STAY)
  })

  it('moves errors with a renamed field and drops them on unmount', async () => {
    const checkInName = shallowRef<string | undefined>('checkIn')
    const showStart = shallowRef(true)
    const stay = mountStay({ checkInName, showStart })
    await typeRange(stay, '2026-11-20', '2026-12-10')
    expect(stay.form()).toBeTruthy()

    const slotOf = () => stay.fieldSlots['checkIn']
    expect(slotOf()?.errors).toEqual([MAX_STAY])

    checkInName.value = 'arrival'
    await settle()
    const issues = (await stay.form().validate()).issues
    expect(issues).toContainEqual({ message: MAX_STAY, path: ['arrival'] })
    expect(issues).not.toContainEqual({ message: MAX_STAY, path: ['checkIn'] })

    showStart.value = false
    await nextTick()
    // The start input left, so the range error now routes to the end field.
    expect(stay.fieldError('checkOut')?.textContent).toBe(MAX_STAY)
    const after = (await stay.form().validate()).issues
    expect(after).not.toContainEqual({ message: MAX_STAY, path: ['arrival'] })
  })
})

describe('date picker errors without a form (FE3)', () => {
  it('marks a field without a form invalid and shows the picker message', async () => {
    const stay = mountStay({ form: false })
    await typeRange(stay, '2026-11-20', '2026-12-10')
    expect(stay.fieldError('checkIn')?.textContent).toBe(MAX_STAY)
    expect(stay.field('checkIn')?.getAttribute('data-state')).toBe('invalid')
    expect(stay.start()?.getAttribute('aria-invalid')).toBe('true')
  })

  it('flows into an unnamed field inside a form', async () => {
    const checkInName = shallowRef<string | undefined>(undefined)
    const onSubmit = vi.fn()
    const stay = mountStay({ checkInName, onSubmit })
    await typeRange(stay, '2026-11-20', '2026-12-10')
    expect(stay.fieldError('checkIn')?.textContent).toBe(MAX_STAY)
  })

  it('keeps the picker description when the field has no GhostFieldError', async () => {
    const errorPart = shallowRef(false)
    const stay = mountStay({ form: false, errorPart })
    await typeRange(stay, '2026-11-20', '2026-12-10')
    expect(stay.field('checkIn')?.getAttribute('data-state')).toBe('invalid')
    expect(describedIds(stay.start())).toContain(pickerDescription('start')?.id)
    expect(pickerDescription('start')?.textContent).toBe(MAX_STAY)
  })

  it('still describes the error when GhostFieldError renders nothing', async () => {
    const stay = mountStay({ form: false, errorSlot: () => null })
    await typeRange(stay, '2026-11-20', '2026-12-10')
    expect(stay.field('checkIn')?.getAttribute('data-state')).toBe('invalid')
    expect(stay.fieldError('checkIn')?.hasAttribute('hidden')).toBe(true)
    // Whichever element carries it, the input's description holds the reason
    // exactly once.
    const description = describedIds(stay.start())
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ')
    expect(description.split(MAX_STAY)).toHaveLength(2)
  })
})

describe('date picker errors in GhostForm (FE4)', () => {
  it('blocks submit for a rejected draft over a valid committed value and focuses the input', async () => {
    const onSubmit = vi.fn()
    const invalidPayloads: GhostFormInvalidPayload<unknown>[] = []
    const stay = mountStay({
      values: { checkIn: d(2026, 11, 20), checkOut: d(2026, 11, 23) },
      onSubmit,
      onInvalid: (payload) => invalidPayloads.push(payload),
    })
    await typeRange(stay, '2026-11-20', '2026-12-10')
    stay.end()?.focus()
    expect(stay.values.checkOut?.toString()).toBe('2026-11-23')

    const result = await stay.form().submit()
    await settle()
    expect(result).toEqual({
      status: 'invalid',
      issues: [{ message: MAX_STAY, path: ['checkIn'] }],
    })
    expect(onSubmit).not.toHaveBeenCalled()
    expect(invalidPayloads).toHaveLength(1)
    expect(invalidPayloads[0]?.fieldErrors['checkIn']).toEqual([MAX_STAY])
    expect(document.activeElement).toBe(stay.start())
  })

  it('reveals uncommitted drafts on submit() and on a native submit', async () => {
    for (const via of ['submit', 'requestSubmit'] as const) {
      const onSubmit = vi.fn()
      const stay = mountStay({
        values: { checkIn: d(2026, 11, 20), checkOut: d(2026, 11, 23) },
        onSubmit,
      })
      await type(stay.end(), '2026-11-24')
      expect(stay.fieldError('checkOut')?.hasAttribute('hidden')).toBe(true)

      if (via === 'submit') {
        await stay.form().submit()
      } else {
        stay.form().element?.requestSubmit()
      }
      await settle()
      expect(stay.fieldError('checkOut')?.textContent).toBe('Confirm this date')
      // The draft stays uncommitted.
      expect(stay.end()?.value).toBe('2026-11-24')
      expect(stay.values.checkOut?.toString()).toBe('2026-11-23')
      expect(onSubmit).not.toHaveBeenCalled()

      stay.wrapper.unmount()
      attached.splice(attached.indexOf(stay.wrapper), 1)
      document.body.innerHTML = ''
    }
  })

  it('counts picker errors in the read APIs and keeps them through clearErrors', async () => {
    let slot:
      | {
          isInvalid: boolean
          issues: readonly StandardSchemaV1.Issue[]
          fieldErrors: Readonly<Record<string, readonly string[]>>
          getFieldIssues: (path: 'checkIn') => readonly StandardSchemaV1.Issue[]
          clearErrors: (path?: 'checkIn') => void
          setFieldErrors: (path: string, messages: readonly string[]) => void
          getFieldError: (path: 'checkIn') => string | undefined
          isFieldInvalid: (path: 'checkIn') => boolean
        }
      | undefined
    const values = shallowReactive<StayValues>({
      checkIn: null,
      checkOut: null,
    })
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostForm,
              { schema: staySchema(), values },
              {
                default: (props: NonNullable<typeof slot>) => {
                  slot = props
                  return h(
                    GhostDatePicker,
                    {
                      selectionMode: 'range',
                      validateRange: validateStay,
                    },
                    {
                      default: () => [
                        h(
                          GhostField,
                          { name: 'checkIn' },
                          {
                            default: () => [
                              h(GhostDatePickerInput, {
                                part: 'start',
                                'aria-label': 'Check-in',
                              }),
                              h(GhostFieldError),
                            ],
                          },
                        ),
                        h(GhostDatePickerInput, {
                          part: 'end',
                          'aria-label': 'Check-out',
                        }),
                      ],
                    },
                  )
                },
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    const start = document.querySelector<HTMLInputElement>(
      'input[aria-label="Check-in"]',
    )
    const end = document.querySelector<HTMLInputElement>(
      'input[aria-label="Check-out"]',
    )
    await type(start, '2026-11-20')
    await type(end, '2026-12-10')
    end?.dispatchEvent(new FocusEvent('blur'))
    await settle()

    const pickerIssue = { message: MAX_STAY, path: ['checkIn'] }
    expect(slot?.isInvalid).toBe(true)
    expect(slot?.issues).toEqual([pickerIssue])
    expect(slot?.fieldErrors).toEqual({ checkIn: [MAX_STAY] })
    expect(slot?.getFieldIssues('checkIn')).toEqual([pickerIssue])
    expect(slot?.getFieldError('checkIn')).toBe(MAX_STAY)
    expect(document.querySelector('form')?.getAttribute('data-state')).toBe(
      'invalid',
    )

    slot?.clearErrors()
    slot?.clearErrors('checkIn')
    slot?.setFieldErrors('checkIn', [])
    await settle()
    expect(slot?.isFieldInvalid('checkIn')).toBe(true)
    expect(slot?.getFieldError('checkIn')).toBe(MAX_STAY)

    // Imperative errors are a separate layer: withheld while the draft error
    // shows, and kept in `issues` after the picker's.
    slot?.setFieldErrors('checkIn', ['Taken'])
    await settle()
    expect(slot?.getFieldError('checkIn')).toBe(MAX_STAY)
    expect(slot?.issues).toEqual([
      { message: 'Taken', path: ['checkIn'] },
      pickerIssue,
    ])
  })

  it('clears revealed errors on imperative reset but keeps draft errors', async () => {
    const stay = mountStay({
      values: { checkIn: d(2026, 11, 20), checkOut: d(2026, 11, 23) },
    })
    await type(stay.end(), '2026-11-24')
    await stay.form().submit()
    await settle()
    expect(stay.fieldError('checkOut')?.textContent).toBe('Confirm this date')

    stay.form().reset()
    await settle()
    expect(stay.fieldError('checkOut')?.hasAttribute('hidden')).toBe(true)
    expect(stay.end()?.value).toBe('2026-11-24')

    await typeRange(stay, '2026-11-20', '2026-12-10')
    stay.form().reset()
    await settle()
    // A rejected draft still describes visible text.
    expect(stay.fieldError('checkIn')?.textContent).toBe(MAX_STAY)
  })

  it('validate() and validateField() report picker issues', async () => {
    const stay = mountStay()
    await typeRange(stay, '2026-11-20', '2026-12-10')

    expect(await stay.form().validate()).toEqual({
      valid: false,
      issues: [
        { message: CHECK_IN_MESSAGE, path: ['checkIn'] },
        { message: MAX_STAY, path: ['checkIn'] },
      ],
    })
    expect(await stay.form().validateField('checkIn')).toEqual([
      { message: CHECK_IN_MESSAGE, path: ['checkIn'] },
      { message: MAX_STAY, path: ['checkIn'] },
    ])
    expect(await stay.form().validateField('checkOut')).toEqual([])
  })

  it('reads picker errors when an async schema check settles', async () => {
    let release: () => void = () => undefined
    const delay = () =>
      new Promise<void>((resolve) => {
        release = resolve
      })
    const onSubmit = vi.fn()
    const stay = mountStay({
      schema: staySchema(delay),
      values: { checkIn: d(2026, 11, 20), checkOut: d(2026, 11, 23) },
      onSubmit,
    })
    await typeRange(stay, '2026-11-20', '2026-12-10')

    const pending = stay.form().submit()
    await nextTick()
    // The draft is fixed while the schema is still checking.
    stay
      .start()
      ?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      )
    await nextTick()
    release()
    expect(await pending).toMatchObject({ status: 'submitted' })
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})
