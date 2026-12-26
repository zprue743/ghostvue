import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

import type { GhostFormSubmitPayload, StandardSchemaV1 } from './ghost-form'
import { useGhostForm } from './use-ghost-form'

interface Deferred<T> {
  promise: Promise<T>
  resolve(value: T): void
  reject(error: unknown): void
}

function createDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

interface ProfileInput {
  displayName: string
  supportEmail: string
  seatLimit: string
  billing: {
    postalCode: string
  }
  webhooks: { url: string }[]
}

interface ProfileOutput {
  displayName: string
  supportEmail: string
  seatLimit: number
  billing: {
    postalCode: string
  }
  webhooks: { url: URL }[]
}

function createSyncProfileSchema(): StandardSchemaV1<
  ProfileInput,
  ProfileOutput
> {
  return {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate(raw) {
        const data = raw as ProfileInput
        const issues: StandardSchemaV1.Issue[] = []

        const displayName = data.displayName.trim()
        if (displayName.length === 0) {
          issues.push({
            message: 'Enter a display name.',
            path: ['displayName'],
          })
        }

        const supportEmail = data.supportEmail.trim().toLowerCase()
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
          issues.push({
            message: 'Enter an address like team@company.com.',
            path: [{ key: 'supportEmail' }],
          })
        }

        const seatLimit = Number(data.seatLimit.trim())
        if (!Number.isInteger(seatLimit) || seatLimit < 1) {
          issues.push({
            message: 'Seat limit must be a whole number of at least 1.',
            path: ['seatLimit'],
          })
        }

        const postalCode = data.billing.postalCode.trim()
        if (postalCode.length < 3) {
          issues.push({
            message: 'Enter a valid billing postal code.',
            path: ['billing', 'postalCode'],
          })
        }

        const webhooks: { url: URL }[] = []
        data.webhooks.forEach((entry, index) => {
          try {
            webhooks.push({ url: new URL(entry.url.trim()) })
          } catch {
            issues.push({
              message: 'Enter a full https:// webhook URL.',
              path: ['webhooks', index, 'url'],
            })
          }
        })

        if (seatLimit > 100 && webhooks.length === 0) {
          issues.push({
            message:
              'Plans above 100 seats require at least one audit webhook.',
          })
        }

        if (issues.length > 0) {
          return { issues }
        }

        return {
          value: {
            displayName,
            supportEmail,
            seatLimit,
            billing: { postalCode },
            webhooks,
          },
        }
      },
    },
  }
}

function mountComposable<TSchema extends StandardSchemaV1, TValues>(
  factory: () => ReturnType<typeof useGhostForm<TSchema, TValues>>,
) {
  let api!: ReturnType<typeof useGhostForm<TSchema, TValues>>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = factory()
        return () => h('form')
      },
    }),
  )
  return { form: api, wrapper }
}

describe('useGhostForm', () => {
  it('delivers transformed schema output without mutating consumer values', async () => {
    const schema = createSyncProfileSchema()
    const values = reactive<ProfileInput>({
      displayName: '  Ada Lovelace  ',
      supportEmail: '  ADA@EXAMPLE.COM ',
      seatLimit: '25',
      billing: { postalCode: 'EC1A 1BB' },
      webhooks: [{ url: 'https://hooks.example.com/audit' }],
    })
    const submittedPayloads: GhostFormSubmitPayload<
      ProfileOutput,
      ProfileInput
    >[] = []
    const onSubmit = vi.fn(
      (payload: GhostFormSubmitPayload<ProfileOutput, ProfileInput>) => {
        submittedPayloads.push(payload)
      },
    )

    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values, onSubmit }),
    )

    const result = await form.submit()

    expect(result.status).toBe('submitted')
    if (result.status === 'submitted') {
      expect(result.output.displayName).toBe('Ada Lovelace')
      expect(result.output.supportEmail).toBe('ada@example.com')
      expect(result.output.seatLimit).toBe(25)
      expect(result.output.webhooks[0]?.url).toBeInstanceOf(URL)
    }
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(submittedPayloads[0]?.output.seatLimit).toBe(25)
    expect(submittedPayloads[0]?.values).toBe(values)
    expect(values.displayName).toBe('  Ada Lovelace  ')
    expect(values.seatLimit).toBe('25')
    wrapper.unmount()
  })

  it('partitions dot-path, PathSegment, array-index, missing, empty, and symbol issues in vendor order', async () => {
    const symbolKey = Symbol('internal')
    const schema: StandardSchemaV1<{
      displayName: string
      billing: { postalCode: string }
      webhooks: { url: string }[]
    }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate() {
          return {
            issues: [
              { message: 'Required', path: ['displayName'] },
              {
                message: 'Bad ZIP',
                path: [{ key: 'billing' }, { key: 'postalCode' }],
              },
              { message: 'Bad URL', path: ['webhooks', 0, 'url'] },
              { message: 'Root conflict' },
              { message: 'Empty path', path: [] },
              { message: 'Symbol key', path: [symbolKey] },
            ],
          }
        },
      },
    }

    const values = reactive({
      displayName: '',
      billing: { postalCode: '' },
      webhooks: [{ url: '' }],
    })
    const onSubmit = vi.fn()
    const onInvalid = vi.fn()

    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values, onSubmit, onInvalid }),
    )

    const result = await form.submit()

    expect(result.status).toBe('invalid')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(onInvalid).toHaveBeenCalledOnce()
    expect(form.isInvalid.value).toBe(true)
    expect(form.isValid.value).toBe(false)
    expect(form.fieldErrors.value).toEqual({
      displayName: ['Required'],
      'billing.postalCode': ['Bad ZIP'],
      'webhooks.0.url': ['Bad URL'],
    })
    expect(form.formErrors.value).toEqual([
      'Root conflict',
      'Empty path',
      'Symbol key',
    ])
    expect(form.issues.value).toHaveLength(6)
    wrapper.unmount()
  })

  it('preserves multiple issues per path in order and returns the first from getFieldError', async () => {
    const schema: StandardSchemaV1<{ password: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate() {
          return {
            issues: [
              {
                message: 'Must be at least 12 characters.',
                path: ['password'],
              },
              { message: 'Must include a number.', path: ['password'] },
            ],
          }
        },
      },
    }
    const values = reactive({ password: 'abc' })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    await form.submit()
    expect(form.getFieldErrors('password')).toEqual([
      'Must be at least 12 characters.',
      'Must include a number.',
    ])
    expect(form.getFieldError('password')).toBe(
      'Must be at least 12 characters.',
    )
    expect(form.getFieldIssues('password')).toHaveLength(2)
    wrapper.unmount()
  })

  it('enforces progressive visibility for submit/change, blur, and change triggers', async () => {
    const schema: StandardSchemaV1<{
      displayName: string
      supportEmail: string
      confirmEmail: string
    }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate(raw) {
          const data = raw as {
            displayName: string
            supportEmail: string
            confirmEmail: string
          }
          const issues: StandardSchemaV1.Issue[] = []
          if (!data.displayName.trim()) {
            issues.push({ message: 'Name required', path: ['displayName'] })
          }
          if (!data.supportEmail.includes('@')) {
            issues.push({ message: 'Email invalid', path: ['supportEmail'] })
          }
          if (data.confirmEmail !== data.supportEmail) {
            issues.push({
              message: 'Emails must match',
              path: ['confirmEmail'],
            })
          }
          return issues.length > 0 ? { issues } : { value: data }
        },
      },
    }

    // 1. Default (submit / change): no premature errors before submit; after submit, editing clears and recomputes cross-field issues.
    const valuesDefault = reactive({
      displayName: '',
      supportEmail: 'bad',
      confirmEmail: 'bad',
    })
    const { form: defaultForm, wrapper: w1 } = mountComposable(() =>
      useGhostForm({ schema, values: valuesDefault }),
    )

    valuesDefault.supportEmail = 'still-bad'
    valuesDefault.confirmEmail = 'still-bad'
    defaultForm.blurField('supportEmail')
    await nextTick()
    expect(defaultForm.fieldErrors.value).toEqual({})
    expect(defaultForm.isFieldDirty('supportEmail')).toBe(true)
    expect(defaultForm.isFieldTouched('supportEmail')).toBe(true)

    await defaultForm.submit()
    expect(defaultForm.fieldErrors.value).toEqual({
      displayName: ['Name required'],
      supportEmail: ['Email invalid'],
    })

    valuesDefault.supportEmail = 'ada@example.com'
    await nextTick()
    expect(defaultForm.fieldErrors.value).toEqual({
      displayName: ['Name required'],
      confirmEmail: ['Emails must match'],
    })
    w1.unmount()

    // 2. validateOn: 'blur': blurring one field reveals only that field.
    const valuesBlur = reactive({
      displayName: '',
      supportEmail: 'bad',
      confirmEmail: 'bad',
    })
    const { form: blurForm, wrapper: w2 } = mountComposable(() =>
      useGhostForm({ schema, values: valuesBlur, validateOn: 'blur' }),
    )
    blurForm.blurField('supportEmail')
    await nextTick()
    expect(blurForm.fieldErrors.value).toEqual({
      supportEmail: ['Email invalid'],
    })
    expect(blurForm.isFieldInvalid('displayName')).toBe(false)
    w2.unmount()

    // 3. validateOn: 'change': editing one field reveals only that field.
    const valuesChange = reactive({
      displayName: '',
      supportEmail: 'bad',
      confirmEmail: 'bad',
    })
    const { form: changeForm, wrapper: w3 } = mountComposable(() =>
      useGhostForm({ schema, values: valuesChange, validateOn: 'change' }),
    )
    valuesChange.supportEmail = 'nope'
    await nextTick()
    expect(changeForm.fieldErrors.value).toEqual({
      supportEmail: ['Email invalid'],
    })
    expect(changeForm.isFieldInvalid('displayName')).toBe(false)
    w3.unmount()
  })

  it('keeps isValidating false for synchronous schemas across microtasks', async () => {
    const schema: StandardSchemaV1<{ name: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: (v) => ({ value: v as { name: string } }),
      },
    }
    const values = reactive({ name: 'Ada' })
    const observedValidating: boolean[] = []

    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    const p = form.submit()
    observedValidating.push(form.isValidating.value)
    await Promise.resolve()
    observedValidating.push(form.isValidating.value)
    await p

    expect(observedValidating).toEqual([false, false])
    wrapper.unmount()
  })

  it('ignores duplicate submits while submitting, while letting submit supersede background validation', async () => {
    const validateCalls: Deferred<StandardSchemaV1.Result<{ name: string }>>[] =
      []
    const schema: StandardSchemaV1<{ name: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate() {
          const d = createDeferred<StandardSchemaV1.Result<{ name: string }>>()
          validateCalls.push(d)
          return d.promise
        },
      },
    }
    const values = reactive({ name: 'Ada' })
    const saveDeferred = createDeferred<undefined>()
    const onSubmit = vi.fn(() => saveDeferred.promise)

    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values, validateOn: 'blur', onSubmit }),
    )

    // Background blur validation is pending (isValidating=true, isSubmitting=false).
    form.blurField('name')
    expect(form.isValidating.value).toBe(true)
    expect(form.isSubmitting.value).toBe(false)
    expect(validateCalls).toHaveLength(1)

    // Submit supersedes background validation.
    const submit1 = form.submit()
    expect(form.isSubmitting.value).toBe(true)
    expect(form.submitCount.value).toBe(1)
    expect(validateCalls).toHaveLength(2)

    // Duplicate submit while isSubmitting=true is ignored.
    const duplicateResult = await form.submit()
    expect(duplicateResult).toEqual({ status: 'ignored' })
    expect(form.submitCount.value).toBe(1)
    expect(validateCalls).toHaveLength(2)

    // Resolve authoritative submit validation; resolve stale background validation later.
    validateCalls[1]?.resolve({ value: { name: 'Ada' } })
    await nextTick()
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(form.isSubmitting.value).toBe(true)

    // Still ignored during async onSubmit.
    expect(await form.submit()).toEqual({ status: 'ignored' })

    validateCalls[0]?.resolve({
      issues: [{ message: 'Stale blur error', path: ['name'] }],
    })
    await nextTick()
    expect(form.fieldErrors.value).toEqual({})

    saveDeferred.resolve(undefined)
    const res1 = await submit1
    expect(res1).toEqual({ status: 'submitted', output: { name: 'Ada' } })
    expect(form.isSubmitting.value).toBe(false)
    wrapper.unmount()
  })

  it('discards out-of-order validation outcomes in both invalid-then-valid and valid-then-invalid races', async () => {
    const deferreds: Deferred<StandardSchemaV1.Result<{ email: string }>>[] = []
    const schema: StandardSchemaV1<{ email: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate() {
          const d = createDeferred<StandardSchemaV1.Result<{ email: string }>>()
          deferreds.push(d)
          return d.promise
        },
      },
    }
    const values = reactive({ email: 'bad' })
    const onSubmit = vi.fn()
    const onInvalid = vi.fn()

    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values, onSubmit, onInvalid }),
    )

    // Race 1: validation A (invalid) starts, then validation B (valid) starts and resolves first.
    const pA = form.validateField('email')
    const pB = form.validateField('email')
    expect(deferreds).toHaveLength(2)

    deferreds[1]?.resolve({ value: { email: 'ada@example.com' } })
    await pB
    expect(form.isValidating.value).toBe(false)
    expect(form.fieldErrors.value).toEqual({})

    deferreds[0]?.resolve({
      issues: [{ message: 'Stale error', path: ['email'] }],
    })
    await pA
    expect(form.isValidating.value).toBe(false)
    expect(form.fieldErrors.value).toEqual({})
    expect(onInvalid).not.toHaveBeenCalled()

    // Race 2: submit S1 starts (would succeed), reset() + submit S2 starts (invalid),
    // S2 finishes invalid first, then S1 resolves with stale output.
    const s1 = form.submit()
    form.reset()
    const s2 = form.submit()
    expect(deferreds).toHaveLength(4)

    deferreds[3]?.resolve({
      issues: [{ message: 'Current error', path: ['email'] }],
    })
    const res2 = await s2
    expect(res2.status).toBe('invalid')
    expect(form.fieldErrors.value).toEqual({ email: ['Current error'] })

    deferreds[2]?.resolve({ value: { email: 'stale@example.com' } })
    const res1 = await s1
    expect(res1).toEqual({ status: 'aborted' })
    expect(onSubmit).not.toHaveBeenCalled()
    expect(form.fieldErrors.value).toEqual({ email: ['Current error'] })
    expect(form.isSubmitting.value).toBe(false)
    expect(form.isValidating.value).toBe(false)
    wrapper.unmount()
  })

  it('aborts pending validation and pending async submit on reset without leaking stale outcomes', async () => {
    const deferreds: Deferred<StandardSchemaV1.Result<{ email: string }>>[] = []
    const schema: StandardSchemaV1<{ email: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate() {
          const d = createDeferred<StandardSchemaV1.Result<{ email: string }>>()
          deferreds.push(d)
          return d.promise
        },
      },
    }
    const values = reactive({ email: 'bad' })
    const onSubmit = vi.fn()

    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values, onSubmit }),
    )

    // Case A: reset while validation is pending, then resolve with issues.
    const s1 = form.submit()
    expect(form.isValidating.value).toBe(true)
    expect(form.isSubmitting.value).toBe(true)

    form.reset()
    expect(form.isValidating.value).toBe(false)
    expect(form.isSubmitting.value).toBe(false)
    expect(form.hasSubmitted.value).toBe(false)
    expect(form.submitCount.value).toBe(0)

    deferreds[0]?.resolve({
      issues: [{ message: 'Late error', path: ['email'] }],
    })
    expect(await s1).toEqual({ status: 'aborted' })
    expect(form.fieldErrors.value).toEqual({})
    expect(form.formErrors.value).toEqual([])
    expect(form.isValidating.value).toBe(false)
    expect(onSubmit).not.toHaveBeenCalled()

    // Case B: reset while validation is pending, then resolve with valid value.
    const s2 = form.submit()
    form.reset()
    deferreds[1]?.resolve({ value: { email: 'ada@example.com' } })
    expect(await s2).toEqual({ status: 'aborted' })
    expect(onSubmit).not.toHaveBeenCalled()

    // Case C: reset after validation succeeded while async onSubmit is in flight.
    const saveDeferred = createDeferred<undefined>()
    onSubmit.mockImplementationOnce(() => saveDeferred.promise)
    const s3 = form.submit()
    deferreds[2]?.resolve({ value: { email: 'ada@example.com' } })
    await nextTick()
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(form.isSubmitting.value).toBe(true)

    form.reset()
    expect(form.isSubmitting.value).toBe(false)
    saveDeferred.resolve(undefined)
    expect(await s3).toEqual({ status: 'aborted' })
    expect(form.isSubmitting.value).toBe(false)
    wrapper.unmount()
  })

  describe('when one submission tracks several pieces of work', () => {
    /**
     * Mounts a form whose first submit tracks `save` and `other`; every later
     * submit has nothing to wait for unless `onLaterSubmit` adds some.
     */
    function mountTrackedForm(
      trackWork: (
        payload: GhostFormSubmitPayload<ProfileOutput, ProfileInput>,
        work: { save: Promise<undefined>; other: Promise<undefined> },
      ) => Promise<undefined> | undefined,
      onLaterSubmit?: () => Promise<undefined>,
    ) {
      const save = createDeferred<undefined>()
      const other = createDeferred<undefined>()
      const values = reactive<ProfileInput>({
        displayName: 'Ada Lovelace',
        supportEmail: 'ada@example.com',
        seatLimit: '25',
        billing: { postalCode: 'EC1A 1BB' },
        webhooks: [],
      })
      let calls = 0
      const onSubmit = vi.fn(
        (payload: GhostFormSubmitPayload<ProfileOutput, ProfileInput>) => {
          calls += 1
          return calls === 1
            ? trackWork(payload, { save: save.promise, other: other.promise })
            : onLaterSubmit?.()
        },
      )
      const { form, wrapper } = mountComposable(() =>
        useGhostForm({ schema: createSyncProfileSchema(), values, onSubmit }),
      )
      return { form, wrapper, onSubmit, save, other }
    }

    const trackingStyles = [
      {
        name: 'two waitUntil promises',
        track: (
          { waitUntil }: GhostFormSubmitPayload<ProfileOutput, ProfileInput>,
          work: { save: Promise<undefined>; other: Promise<undefined> },
        ) => {
          waitUntil(work.save)
          waitUntil(work.other)
          return undefined
        },
      },
      {
        name: 'a waitUntil promise and a returned promise',
        track: (
          { waitUntil }: GhostFormSubmitPayload<ProfileOutput, ProfileInput>,
          work: { save: Promise<undefined>; other: Promise<undefined> },
        ) => {
          waitUntil(work.save)
          return work.other
        },
      },
    ]
    const completionOrders = [
      { fails: 'other', pending: 'save' },
      { fails: 'save', pending: 'other' },
    ] as const

    for (const { name, track } of trackingStyles) {
      for (const { fails, pending } of completionOrders) {
        it(`stays busy after ${fails} fails until ${pending} settles, with ${name}`, async () => {
          const tracked = mountTrackedForm(track)
          const { form, wrapper, onSubmit } = tracked
          const failure = new Error(`${fails} failed`)
          const settled = vi.fn()
          const first = form.submit().catch((error: unknown) => error)
          void first.then(settled)
          expect(onSubmit).toHaveBeenCalledOnce()

          tracked[fails].reject(failure)
          await flushPromises()

          expect(form.isSubmitting.value).toBe(true)
          expect(form.isPending.value).toBe(true)
          expect(form.formProps.value['aria-busy']).toBe('true')
          expect(settled).not.toHaveBeenCalled()
          expect(await form.submit()).toEqual({ status: 'ignored' })
          expect(onSubmit).toHaveBeenCalledOnce()
          expect(form.submitCount.value).toBe(1)

          tracked[pending].resolve(undefined)
          expect(await first).toBe(failure)
          expect(form.isSubmitting.value).toBe(false)
          expect(form.isPending.value).toBe(false)
          expect(form.formProps.value['aria-busy']).toBeUndefined()

          expect((await form.submit()).status).toBe('submitted')
          expect(onSubmit).toHaveBeenCalledTimes(2)
          wrapper.unmount()
        })
      }
    }

    // Vitest fails the run on an unhandled rejection, so these cases also
    // prove that later failures stay handled.
    it('reports the failure that happened first and swallows later ones', async () => {
      const { form, wrapper, save, other } = mountTrackedForm(
        ({ waitUntil }, work) => {
          waitUntil(work.save)
          waitUntil(work.other)
          return undefined
        },
      )
      const original = new Error('other failed first')
      const first = form.submit().catch((error: unknown) => error)

      other.reject(original)
      await flushPromises()
      save.reject(new Error('save failed later'))

      expect(await first).toBe(original)
      expect(form.isSubmitting.value).toBe(false)
      wrapper.unmount()
    })

    it('handles work that is registered late and fails before earlier work settles', async () => {
      const late = createDeferred<undefined>()
      let register: ((promise: Promise<unknown>) => void) | undefined
      const { form, wrapper, save } = mountTrackedForm(
        ({ waitUntil }, work) => {
          register = waitUntil
          return work.save
        },
      )
      const failure = new Error('late work failed')
      const first = form.submit().catch((error: unknown) => error)

      register?.(late.promise)
      late.reject(failure)
      // A macrotask, because Node reports unhandled rejections between tasks.
      await new Promise((resolve) => setTimeout(resolve))
      expect(form.isSubmitting.value).toBe(true)

      save.resolve(undefined)
      expect(await first).toBe(failure)
      expect(form.isSubmitting.value).toBe(false)
      wrapper.unmount()
    })

    it('stays busy for registered work when the handler then throws', async () => {
      const failure = new Error('handler threw')
      const { form, wrapper, onSubmit, save } = mountTrackedForm(
        ({ waitUntil }, work) => {
          waitUntil(work.save)
          throw failure
        },
      )
      const first = form.submit().catch((error: unknown) => error)
      await flushPromises()

      expect(form.isSubmitting.value).toBe(true)
      expect(await form.submit()).toEqual({ status: 'ignored' })
      expect(onSubmit).toHaveBeenCalledOnce()

      save.resolve(undefined)
      expect(await first).toBe(failure)
      expect(form.isSubmitting.value).toBe(false)
      wrapper.unmount()
    })

    it('ignores late completions of a reset submit while a newer submit is saving', async () => {
      const newerSave = createDeferred<undefined>()
      const { form, wrapper, onSubmit, save, other } = mountTrackedForm(
        ({ waitUntil }, work) => {
          waitUntil(work.save)
          waitUntil(work.other)
          return undefined
        },
        () => newerSave.promise,
      )
      const cancelled = form.submit()
      form.reset()
      expect(form.isSubmitting.value).toBe(false)

      const newer = form.submit()
      expect(onSubmit).toHaveBeenCalledTimes(2)

      other.reject(new Error('cancelled work failed'))
      await flushPromises()
      expect(form.isSubmitting.value).toBe(true)
      save.resolve(undefined)
      expect(await cancelled).toEqual({ status: 'aborted' })
      expect(form.isSubmitting.value).toBe(true)
      expect(await form.submit()).toEqual({ status: 'ignored' })

      newerSave.resolve(undefined)
      expect((await newer).status).toBe('submitted')
      expect(form.isSubmitting.value).toBe(false)
      wrapper.unmount()
    })

    it('aborts without reporting a failure when unmounted mid-save', async () => {
      const { form, wrapper, save, other } = mountTrackedForm(
        ({ waitUntil }, work) => {
          waitUntil(work.save)
          return work.other
        },
      )
      const cancelled = form.submit()
      wrapper.unmount()
      expect(form.isSubmitting.value).toBe(false)

      other.reject(new Error('cancelled work failed'))
      save.reject(new Error('cancelled save failed'))
      expect(await cancelled).toEqual({ status: 'aborted' })
      expect(form.isSubmitting.value).toBe(false)
    })
  })

  describe('server errors that arrive after an edit', () => {
    interface Row {
      id: string
      url: string
    }
    interface SaveValues {
      slug: string
      owner: string
      tags: string[]
      rows: Row[]
    }
    type Validate = (
      values: SaveValues,
    ) => ReturnType<StandardSchemaV1<SaveValues>['~standard']['validate']>

    /** A form whose save is held open until the test reports its errors. */
    function mountHeldSave(
      validate: Validate = (value) => ({ value }),
      revalidateOn: 'change' | 'submit' = 'change',
    ) {
      const state = ref<SaveValues>({
        slug: 'taken-org',
        owner: 'ada',
        tags: ['a', 'b'],
        rows: [
          { id: 'one', url: 'same' },
          { id: 'two', url: 'same' },
          { id: 'three', url: 'other' },
        ],
      })
      const saves: {
        payload: GhostFormSubmitPayload<unknown, SaveValues>
        done: Deferred<undefined>
      }[] = []
      const { form, wrapper } = mountComposable<
        StandardSchemaV1<SaveValues>,
        SaveValues
      >(() =>
        useGhostForm({
          schema: {
            '~standard': {
              version: 1,
              vendor: 'test',
              validate: (raw) => validate(raw as SaveValues),
            },
          },
          values: () => state.value,
          revalidateOn,
          onSubmit: (payload) => {
            const done = createDeferred<undefined>()
            saves.push({ payload, done })
            payload.waitUntil(done.promise)
          },
        }),
      )
      function latest() {
        const save = saves.at(-1)
        if (!save) throw new Error('no save is pending')
        return save
      }
      return { form, wrapper, state, saves, latest }
    }

    it('drops an error for a value the user replaced and keeps the others', async () => {
      const { form, wrapper, state, saves, latest } = mountHeldSave()
      const submitted = form.submit()
      state.value.slug = 'fresh-org'
      // Reported before Vue flushes the edit, then again after it.
      latest().payload.setFieldErrors('slug', ['Taken.'])
      expect(form.getFieldErrors('slug')).toEqual([])
      await flushPromises()
      latest().payload.setFieldErrors('slug', ['Taken.'])
      latest().payload.setFieldErrors('owner', ['Unknown owner.'])
      latest().payload.setFormErrors(['Not saved.'])

      expect(form.getFieldErrors('slug')).toEqual([])
      expect(form.getFieldErrors('owner')).toEqual(['Unknown owner.'])
      expect(form.formErrors.value).toEqual(['Not saved.'])
      expect(state.value.slug).toBe('fresh-org')

      // The edit does not release the duplicate-submit guard.
      expect(await form.submit()).toEqual({ status: 'ignored' })
      expect(saves).toHaveLength(1)
      latest().done.resolve(undefined)
      expect((await submitted).status).toBe('submitted')

      // The next submit is judged on the new value.
      const next = form.submit()
      latest().payload.setFieldErrors('slug', ['Also taken.'])
      expect(form.getFieldErrors('slug')).toEqual(['Also taken.'])
      latest().done.resolve(undefined)
      await next
      wrapper.unmount()
    })

    it('keeps the error when the user types the submitted value again', async () => {
      const { form, wrapper, state, latest } = mountHeldSave()
      void form.submit()
      state.value.slug = 'fresh-org'
      await flushPromises()
      state.value.slug = 'taken-org'
      await flushPromises()
      latest().payload.setFieldErrors('slug', ['Taken.'])
      expect(form.getFieldErrors('slug')).toEqual(['Taken.'])
      wrapper.unmount()
    })

    it('does not let a stale response clear the errors of the new value', async () => {
      const { form, wrapper, state, latest } = mountHeldSave((value) =>
        value.slug
          ? { value }
          : { issues: [{ message: 'Enter a handle.', path: ['slug'] }] },
      )
      void form.submit()
      state.value.slug = ''
      await flushPromises()
      expect(form.getFieldErrors('slug')).toEqual(['Enter a handle.'])
      latest().payload.setFieldErrors('slug', [])
      latest().payload.setFieldErrors('slug', ['Taken.'])
      expect(form.getFieldErrors('slug')).toEqual(['Enter a handle.'])
      wrapper.unmount()
    })

    it.each<[string, (rows: Row[]) => Row[], number | null]>([
      [
        'was swapped',
        (rows) => [...rows.slice(0, 2).reverse(), ...rows.slice(2)],
        1,
      ],
      ['was deleted', (rows) => rows.slice(1), null],
      [
        'was pushed down by an insert',
        (rows) => [{ id: 'new', url: 'same' }, ...rows],
        1,
      ],
      [
        'moved and was edited',
        (rows) => {
          const [first, ...rest] = rows
          if (first) first.url = 'edited'
          return first ? [...rest, first] : rest
        },
        null,
      ],
    ])('follows a row that %s', async (_name, change, target) => {
      const { form, wrapper, state, latest } = mountHeldSave()
      void form.submit()
      state.value.rows = change(state.value.rows)
      await flushPromises()
      latest().payload.setFieldErrors('rows.0.url', ['Unreachable.'])
      latest().payload.setFieldErrors('slug', ['Taken.'])
      expect(form.issues.value).toEqual([
        ...(target === null
          ? []
          : [
              {
                message: 'Unreachable.',
                path: ['rows', String(target), 'url'],
              },
            ]),
        { message: 'Taken.', path: ['slug'] },
      ])
      wrapper.unmount()
    })

    it('follows in-place row changes and drops errors for removed rows', () => {
      const { form, wrapper, state, latest } = mountHeldSave()
      void form.submit()
      state.value.rows.splice(2, 1)
      state.value.tags.reverse()
      latest().payload.setFieldErrors('rows.2.url', ['Unreachable.'])
      latest().payload.setFieldErrors('rows.2.unknown', ['Unreachable.'])
      latest().payload.setFieldErrors('tags', ['Bad tags.'])
      latest().payload.setFieldErrors('rows.0.url', ['Still here.'])
      expect(form.issues.value).toEqual([
        { message: 'Still here.', path: ['rows', '0', 'url'] },
      ])
      wrapper.unmount()
    })

    it('keeps the error of an unchanged field when values are replaced immutably', async () => {
      const { form, wrapper, state, latest } = mountHeldSave()
      void form.submit()
      state.value = {
        ...state.value,
        owner: 'grace',
        rows: state.value.rows.map((row, index) =>
          index === 1 ? { ...row, url: 'edited' } : { ...row },
        ),
      }
      await flushPromises()
      latest().payload.setFieldErrors('slug', ['Taken.'])
      latest().payload.setFieldErrors('owner', ['Unknown owner.'])
      latest().payload.setFieldErrors('rows.0.url', ['Unreachable.'])
      latest().payload.setFieldErrors('rows.1.url', ['Unreachable.'])
      expect(Object.keys(form.fieldErrors.value)).toEqual([
        'slug',
        'rows.0.url',
      ])
      wrapper.unmount()
    })

    it('compares with the value that was validated, not the one at save time', async () => {
      const check = createDeferred<undefined>()
      const { form, wrapper, state, latest } = mountHeldSave((value) => {
        const snapshot = { ...value }
        return check.promise.then(() => ({ value: snapshot }))
      }, 'submit')
      void form.submit()
      state.value.slug = 'fresh-org'
      check.resolve(undefined)
      await flushPromises()
      expect(latest().payload.output).toMatchObject({ slug: 'taken-org' })
      latest().payload.setFieldErrors('slug', ['Taken.'])
      expect(form.getFieldErrors('slug')).toEqual([])
      wrapper.unmount()
    })

    it('keeps errors that arrive while an earlier edit is still being checked', async () => {
      let check = Promise.resolve()
      const { form, wrapper, state, latest } = mountHeldSave((value) =>
        check.then(() => ({ value })),
      )
      void form.submit()
      await flushPromises()
      const held = createDeferred<undefined>()
      check = held.promise.then(() => undefined)
      state.value.slug = 'fresh-org'
      await nextTick()
      expect(form.isValidating.value).toBe(true)

      latest().payload.setFieldErrors('owner', ['Unknown owner.'])
      latest().payload.setFieldErrors('tags', ['Bad tags.'])
      latest().payload.setFormErrors(['Not saved.'])
      form.clearErrors('tags')
      held.resolve(undefined)
      await flushPromises()
      expect(form.isValidating.value).toBe(false)
      expect(form.fieldErrors.value).toEqual({ owner: ['Unknown owner.'] })
      expect(form.formErrors.value).toEqual(['Not saved.'])

      // Editing the field answers its error. The form error has no field, so it
      // stays until the next explicit check.
      state.value.owner = 'grace'
      await flushPromises()
      expect(form.issues.value).toEqual([{ message: 'Not saved.' }])
      wrapper.unmount()
    })

    it('ignores errors of a save that a reset cancelled', () => {
      const { form, wrapper, saves } = mountHeldSave()
      void form.submit()
      form.reset()
      void form.submit()
      saves[0]?.payload.setFieldErrors('slug', ['Taken.'])
      expect(form.issues.value).toEqual([])
      saves[1]?.payload.setFieldErrors('slug', ['Still taken.'])
      expect(form.getFieldErrors('slug')).toEqual(['Still taken.'])
      wrapper.unmount()
    })
  })

  describe('errors the app set', () => {
    interface AccountValues {
      email: string
      name: string
      guests: { name: string }[]
    }

    function mountAccount(
      options: {
        revalidateOn?: 'change' | 'blur' | 'submit'
        initialIssues?: readonly StandardSchemaV1.Issue[]
      } = {},
      wait: () => Promise<unknown> | undefined = () => undefined,
    ) {
      const values = reactive<AccountValues>({
        email: 'taken@example.com',
        name: 'Ada',
        guests: [{ name: 'Grace' }],
      })
      const mounted = mountComposable<
        StandardSchemaV1<AccountValues>,
        AccountValues
      >(() =>
        useGhostForm({
          ...options,
          values,
          schema: {
            '~standard': {
              version: 1,
              vendor: 'test',
              validate(raw) {
                const data = raw as AccountValues
                const issues: StandardSchemaV1.Issue[] = []
                if (!data.email.includes('@')) {
                  issues.push({ message: 'Not an email.', path: ['email'] })
                }
                if (!data.name) {
                  issues.push({ message: 'Enter a name.', path: ['name'] })
                }
                if (data.name === data.email) {
                  issues.push({ message: 'Name and email are the same.' })
                }
                const result: StandardSchemaV1.Result<AccountValues> =
                  issues.length > 0 ? { issues } : { value: data }
                const pending = wait()
                return pending ? pending.then(() => result) : result
              },
            },
          },
        }),
      )
      return { ...mounted, values }
    }

    describe.each([
      ['a sync schema', (): undefined => undefined],
      ['an async schema', () => Promise.resolve()],
    ] as const)('with %s', (_name, wait) => {
      it.each(['change', 'blur'] as const)(
        'keeps them through other fields, until their own changed (%s)',
        async (revalidateOn) => {
          const { form, wrapper, values } = mountAccount({ revalidateOn }, wait)
          async function edit(path: 'email' | 'name', value: string) {
            values[path] = value
            await flushPromises()
            form.blurField(path)
            await flushPromises()
          }
          await form.submit()
          form.setFieldErrors('email', ['Taken.'])
          form.setFormErrors(['Not saved.'])

          await edit('name', '')
          expect(form.fieldErrors.value).toEqual({
            email: ['Taken.'],
            name: ['Enter a name.'],
          })
          await edit('name', 'Grace')
          expect(form.fieldErrors.value).toEqual({ email: ['Taken.'] })

          await edit('email', 'free@example.com')
          expect(form.fieldErrors.value).toEqual({})
          expect(form.formErrors.value).toEqual(['Not saved.'])
          expect(form.isInvalid.value).toBe(true)

          expect((await form.submit()).status).toBe('submitted')
          expect(form.isInvalid.value).toBe(false)
          wrapper.unmount()
        },
      )

      it('drops them all for validate(), and one for validateField()', async () => {
        const { form, wrapper } = mountAccount({ revalidateOn: 'submit' }, wait)
        await form.submit()
        form.setFieldErrors('email', ['Taken.'])
        form.setFieldErrors('name', ['Unknown name.'])
        form.setFormErrors(['Not saved.'])

        expect(await form.validateField('email')).toEqual([])
        expect(form.fieldErrors.value).toEqual({ name: ['Unknown name.'] })
        expect(form.formErrors.value).toEqual(['Not saved.'])

        expect((await form.validate()).valid).toBe(true)
        expect(form.issues.value).toEqual([])
        wrapper.unmount()
      })
    })

    it('keeps them after an edit until a check runs, with revalidateOn="submit"', async () => {
      const { form, wrapper, values } = mountAccount({ revalidateOn: 'submit' })
      await form.submit()
      form.setFieldErrors('email', ['Taken.'])
      values.email = 'free@example.com'
      await flushPromises()
      expect(form.getFieldErrors('email')).toEqual(['Taken.'])
      await form.submit()
      expect(form.issues.value).toEqual([])
      wrapper.unmount()
    })

    it('is about the value it was set for, also right after an edit', async () => {
      const { form, wrapper, values } = mountAccount()
      await form.submit()
      const [guest] = values.guests
      if (!guest) throw new Error('missing guest')

      // The app corrects the values and reports on them in one go.
      values.email = 'ada@example.org'
      guest.name = 'Edsger'
      form.setFieldErrors('email', ['Taken.'])
      form.setFieldErrors('guests', ['A guest is already registered.'])
      await flushPromises()
      expect(form.fieldErrors.value).toEqual({
        email: ['Taken.'],
        guests: ['A guest is already registered.'],
      })
      expect(form.isFieldDirty('email')).toBe(true)

      values.email = 'free@example.com'
      guest.name = 'Barbara'
      await flushPromises()
      expect(form.fieldErrors.value).toEqual({})
      wrapper.unmount()
    })

    it('is answered by an edit made before an error above it is set', async () => {
      const { form, wrapper, values } = mountAccount()
      await form.submit()
      form.setFieldErrors('guests.0.name', ['Unknown guest.'])
      const [guest] = values.guests
      if (guest) guest.name = 'Edsger'
      form.setFieldErrors('guests', ['A guest is already registered.'])
      await flushPromises()
      expect(form.fieldErrors.value).toEqual({
        guests: ['A guest is already registered.'],
      })
      wrapper.unmount()
    })

    it('is answered by a change below its path', async () => {
      const { form, wrapper, values } = mountAccount()
      await form.submit()
      form.setFieldErrors('guests', ['A guest is already registered.'])
      values.name = 'Grace'
      await flushPromises()
      expect(form.fieldErrors.value).toEqual({
        guests: ['A guest is already registered.'],
      })
      const [guest] = values.guests
      if (guest) guest.name = 'Edsger'
      await flushPromises()
      expect(form.fieldErrors.value).toEqual({})
      wrapper.unmount()
    })

    it('waits for the newest check when an answer is overtaken', async () => {
      const checks: Deferred<undefined>[] = []
      const { form, wrapper, values } = mountAccount({}, () => {
        const check = createDeferred<undefined>()
        checks.push(check)
        return check.promise
      })
      const submitted = form.submit()
      checks[0]?.resolve(undefined)
      await submitted
      form.setFieldErrors('email', ['Taken.'])

      values.email = 'free@example.com'
      await nextTick()
      values.name = 'Grace'
      await nextTick()
      expect(checks).toHaveLength(3)
      checks[1]?.resolve(undefined)
      await flushPromises()
      expect(form.getFieldErrors('email')).toEqual(['Taken.'])
      checks[2]?.resolve(undefined)
      await flushPromises()
      expect(form.getFieldErrors('email')).toEqual([])

      // An error set during a check describes the current value.
      values.name = 'Ada'
      await nextTick()
      form.setFieldErrors('email', ['Also taken.'])
      checks[3]?.resolve(undefined)
      await flushPromises()
      expect(form.getFieldErrors('email')).toEqual(['Also taken.'])
      wrapper.unmount()
    })

    it('lists the messages of the schema first', async () => {
      const { form, wrapper, values } = mountAccount({ revalidateOn: 'submit' })
      values.email = 'nope'
      form.setFieldErrors('email', ['Taken.'])
      form.setFormErrors(['Not saved.'])
      await form.validateField('name')
      expect(form.fieldErrors.value).toEqual({
        email: ['Not an email.', 'Taken.'],
      })
      expect(form.issues.value).toEqual([
        { message: 'Not an email.', path: ['email'] },
        { message: 'Taken.', path: ['email'] },
        { message: 'Not saved.' },
      ])
      form.setFieldErrors('email', [])
      form.setFormErrors([])
      expect(form.issues.value).toEqual([])
      wrapper.unmount()
    })

    it('never blocks a submit, and goes with a reset', async () => {
      const { form, wrapper } = mountAccount()
      form.setFieldErrors('email', ['Taken.'])
      expect((await form.submit()).status).toBe('submitted')
      form.setFieldErrors('email', ['Taken.'])
      form.reset()
      expect(form.issues.value).toEqual([])
      wrapper.unmount()
    })

    it('replaces initialIssues with the first check of any kind', async () => {
      const { form, wrapper, values } = mountAccount({
        initialIssues: [{ message: 'Taken.', path: ['email'] }],
      })
      expect(form.getFieldErrors('email')).toEqual(['Taken.'])
      values.name = 'Grace'
      await flushPromises()
      expect(form.issues.value).toEqual([])
      wrapper.unmount()
    })
  })

  describe('without a schema', () => {
    function mountNote(novalidate?: boolean) {
      const values = reactive({ title: '', tags: ['a'] })
      const onSubmit = vi.fn()
      const mounted = mountComposable<
        StandardSchemaV1<typeof values>,
        typeof values
      >(() => useGhostForm({ values, novalidate, onSubmit }))
      return { ...mounted, values, onSubmit }
    }

    it('hands over the values themselves', async () => {
      const { form, wrapper, values, onSubmit } = mountNote()
      expect(await form.validate()).toEqual({
        valid: true,
        output: values,
        issues: [],
      })
      const result = await form.submit()
      expect(result.status === 'submitted' && result.output).toBe(values)
      expect(onSubmit).toHaveBeenCalledTimes(1)
      wrapper.unmount()
    })

    it('leaves the rules to the browser unless told otherwise', () => {
      for (const [option, expected] of [
        [undefined, undefined],
        [false, undefined],
        [true, true],
      ] as const) {
        const { form, wrapper } = mountNote(option)
        expect(form.formProps.value.novalidate).toBe(expected)
        wrapper.unmount()
      }
    })

    it('keeps app errors and dirty state as with a schema', async () => {
      const { form, wrapper, values } = mountNote()
      form.setFieldErrors('title', ['Taken.'])
      form.setFormErrors(['Not saved.'])
      values.tags.push('b')
      await flushPromises()
      expect(form.fieldErrors.value).toEqual({ title: ['Taken.'] })
      values.title = 'Free'
      await flushPromises()
      expect(form.fieldErrors.value).toEqual({})
      expect(form.formErrors.value).toEqual(['Not saved.'])
      expect(form.isDirty.value).toBe(true)
      form.reset()
      expect(form.isDirty.value).toBe(false)
      expect(form.issues.value).toEqual([])
      wrapper.unmount()
    })

    it('checks a step: drops its own app errors and keeps the others', async () => {
      const { form, wrapper } = mountNote()
      expect(await form.validateFields([])).toEqual({ status: 'valid' })
      form.setFieldErrors('title', ['Taken.'])
      form.setFieldErrors('tags.0', ['Unknown tag.'])
      form.setFormErrors(['Not saved.'])

      const pending = form.validateFields(['title'])
      form.reset()
      expect(await pending).toEqual({ status: 'superseded' })

      form.setFieldErrors('title', ['Taken.'])
      form.setFieldErrors('tags.0', ['Unknown tag.'])
      expect(await form.validateFields(['title'])).toEqual({ status: 'valid' })
      expect(form.fieldErrors.value).toEqual({ 'tags.0': ['Unknown tag.'] })
      expect(await form.validateFields(['tags'])).toEqual({ status: 'valid' })
      expect(form.fieldErrors.value).toEqual({})
      expect(form.hasSubmitted.value).toBe(false)
      wrapper.unmount()
    })
  })

  describe('state of list rows', () => {
    interface Item {
      name: string
    }
    interface Row {
      url: string
      items: Item[]
    }
    interface ListValues {
      title: string
      rows: Row[]
      tags: string[]
    }

    function row(url: string, ...items: string[]): Row {
      return { url, items: items.map((name) => ({ name })) }
    }

    /** Rows need a URL with "https"; the third argument holds async checks. */
    function mountList(
      rows: Row[],
      options: {
        validateOn?: 'submit' | 'change'
        revalidateOn?: 'change' | 'submit'
      } = { revalidateOn: 'submit' },
      wait: () => Promise<unknown> | undefined = () => undefined,
    ) {
      const values = reactive<ListValues>({
        title: 'Hooks',
        rows,
        tags: ['a', 'b'],
      })
      let checks = 0
      const mounted = mountComposable<StandardSchemaV1<ListValues>, ListValues>(
        () =>
          useGhostForm({
            ...options,
            values,
            schema: {
              '~standard': {
                version: 1,
                vendor: 'test',
                validate(raw) {
                  checks += 1
                  const data = raw as ListValues
                  const issues: StandardSchemaV1.Issue[] = []
                  if (data.rows.length === 0) {
                    issues.push({ message: 'Add a row.', path: ['rows'] })
                  }
                  data.rows.forEach((entry, index) => {
                    if (!entry.url.startsWith('https')) {
                      issues.push({
                        message: `Bad: ${entry.url}`,
                        path: [{ key: 'rows' }, index, 'url'],
                      })
                    }
                  })
                  const result: StandardSchemaV1.Result<ListValues> =
                    issues.length > 0 ? { issues } : { value: data }
                  const pending = wait()
                  return pending ? pending.then(() => result) : result
                },
              },
            },
          }),
      )
      return { ...mounted, values, checks: () => checks }
    }

    function errorPaths(form: { fieldErrors: { value: object } }): string[] {
      return Object.keys(form.fieldErrors.value)
    }

    it.each<[string, (rows: Row[]) => void, number | null]>([
      ['push', (rows) => rows.push(row('https://new')), 1],
      ['insert above', (rows) => rows.unshift(row('https://new')), 2],
      ['remove above', (rows) => rows.splice(0, 1), 0],
      ['remove itself', (rows) => rows.splice(1, 1), null],
      ['reverse', (rows) => rows.reverse(), 1],
      ['move to the end', (rows) => rows.push(...rows.splice(1, 1)), 2],
      ['sort', (rows) => rows.sort((a, b) => a.url.localeCompare(b.url)), 0],
      [
        'remove and add in one step',
        (rows) => {
          rows.splice(0, 1)
          rows.push(row('https://new'))
        },
        0,
      ],
    ])(
      'moves errors, touched and dirty with the row: %s',
      async (_name, change, target) => {
        const { form, wrapper, values } = mountList([
          row('https://one'),
          row('two'),
          row('https://three'),
        ])
        const [, second] = values.rows
        if (second) second.url = 'http://two'
        await flushPromises()
        form.touchField('rows.1.url')
        await form.submit()
        form.setFieldErrors('rows.1.items', ['Unknown item.'])

        change(values.rows)
        await flushPromises()
        const path = `rows.${String(target)}`
        expect(errorPaths(form)).toEqual(
          target === null ? [] : [`${path}.url`, `${path}.items`],
        )
        expect(form.issues.value).toEqual(
          target === null
            ? []
            : [
                {
                  message: 'Bad: http://two',
                  path: [{ key: 'rows' }, target, 'url'],
                },
                {
                  message: 'Unknown item.',
                  path: ['rows', String(target), 'items'],
                },
              ],
        )
        for (let index = 0; index < values.rows.length; index += 1) {
          const name = `rows.${String(index)}.url` as `rows.${number}.url`
          expect(form.isFieldTouched(name)).toBe(index === target)
          expect(form.isFieldDirty(name)).toBe(index === target)
        }
        expect(form.isFieldDirty('rows')).toBe(true)

        // What is still wrong is found again by the next check, in place.
        await form.validate()
        expect(errorPaths(form)).toEqual(target === null ? [] : [`${path}.url`])
        wrapper.unmount()
      },
    )

    it('means the row that is there now, before Vue has flushed the move', () => {
      const { form, wrapper, values } = mountList([
        row('https://one'),
        row('https://two'),
      ])
      values.rows.splice(0, 1)
      form.setFieldErrors('rows.0.url', ['Unreachable.'])
      form.touchField('rows.0.url')
      values.rows.unshift(row('https://zero'))
      form.setFieldErrors('rows.0.url', ['Unknown.'])
      expect(form.fieldErrors.value).toEqual({
        'rows.1.url': ['Unreachable.'],
        'rows.0.url': ['Unknown.'],
      })
      expect(form.isFieldTouched('rows.1.url')).toBe(true)
      expect(form.isFieldTouched('rows.0.url')).toBe(false)
      wrapper.unmount()
    })

    it('stays at the index without an identity: copies, strings and doubles', async () => {
      const shared = row('https://shared')
      const { form, wrapper, values } = mountList([
        row('https://one'),
        row('https://two'),
        shared,
        shared,
      ])
      for (const path of ['rows.1.url', 'rows.2.url', 'tags.1']) {
        form.setFieldErrors(path, ['Wrong.'])
      }
      values.rows = values.rows.map((entry, index) =>
        index < 2 ? { ...entry } : entry,
      )
      values.tags.reverse()
      await flushPromises()
      expect(errorPaths(form)).toEqual(['rows.1.url', 'rows.2.url', 'tags.1'])

      values.rows.splice(1)
      values.tags.pop()
      await flushPromises()
      expect(errorPaths(form)).toEqual([])
      wrapper.unmount()
    })

    it('keeps the errors of the list itself on the list', async () => {
      const { form, wrapper, values } = mountList([
        row('https://one'),
        row('https://two'),
      ])
      form.setFieldErrors('rows', ['Too many of the same kind.'])
      values.rows.reverse()
      await flushPromises()
      expect(errorPaths(form)).toEqual(['rows'])
      wrapper.unmount()
    })

    it('follows a row of a nested list when either list moves', async () => {
      const { form, wrapper, values } = mountList([
        row('https://one', 'a', 'b'),
        row('https://two', 'c'),
      ])
      form.setFieldErrors('rows.0.items.1.name', ['Unknown.'])
      const [first] = values.rows
      first?.items.reverse()
      values.rows.reverse()
      await flushPromises()
      expect(errorPaths(form)).toEqual(['rows.1.items.0.name'])
      wrapper.unmount()
    })

    it('does not treat a move as an edit of the fields in the row', async () => {
      const { form, wrapper, values, checks } = mountList(
        [row('one'), row('https://two')],
        { validateOn: 'change' },
      )
      values.rows.reverse()
      await flushPromises()
      expect(checks()).toBe(1)
      expect(errorPaths(form)).toEqual([])
      expect(form.isFieldDirty('rows')).toBe(true)
      expect(form.isFieldDirty('rows.0.url')).toBe(false)
      expect(form.isFieldDirty('rows.1.url')).toBe(false)

      // A move and an edit of the row in one step is an edit.
      const [, wrong] = values.rows
      values.rows.reverse()
      if (wrong) wrong.url = 'other'
      await flushPromises()
      expect(form.isFieldDirty('rows.0.url')).toBe(true)
      expect(errorPaths(form)).toEqual(['rows.0.url'])
      wrapper.unmount()
    })

    it('checks a list again that was loaded after setup', async () => {
      const { form, wrapper, values } = mountList([], {})
      await form.submit()
      expect(errorPaths(form)).toEqual(['rows'])
      values.rows = [row('one'), row('https://two')]
      await flushPromises()
      expect(errorPaths(form)).toEqual(['rows.0.url'])
      values.rows.reverse()
      await flushPromises()
      expect(errorPaths(form)).toEqual(['rows.1.url'])
      values.rows.splice(0)
      await flushPromises()
      expect(errorPaths(form)).toEqual(['rows'])
      wrapper.unmount()
    })

    it('puts the result of an async check on the rows it was about', async () => {
      let check = createDeferred<undefined>()
      const { form, wrapper, values } = mountList(
        [row('one'), row('https://two')],
        { revalidateOn: 'submit' },
        () => check.promise,
      )
      const submitted = form.submit()
      values.rows.reverse()
      await flushPromises()
      check.resolve(undefined)
      expect(await submitted).toEqual({
        status: 'invalid',
        issues: [{ message: 'Bad: one', path: [{ key: 'rows' }, 1, 'url'] }],
      })
      expect(errorPaths(form)).toEqual(['rows.1.url'])

      check = createDeferred()
      const checked = form.validateField('rows.1.url')
      values.rows.reverse()
      await flushPromises()
      check.resolve(undefined)
      expect(await checked).toHaveLength(1)
      expect(errorPaths(form)).toEqual(['rows.0.url'])

      // The only wrong row is removed: this submit still has no valid output.
      check = createDeferred()
      const removed = form.submit()
      values.rows.splice(0, 1)
      await flushPromises()
      check.resolve(undefined)
      expect((await removed).status).toBe('invalid')
      expect(errorPaths(form)).toEqual([])
      wrapper.unmount()
    })

    it('returns the issues of validate() at the rows they are about', async () => {
      let check = createDeferred<undefined>()
      const { form, wrapper, values } = mountList(
        [row('one'), row('https://two')],
        { revalidateOn: 'submit' },
        () => check.promise,
      )
      const checked = form.validate()
      values.rows.reverse()
      await flushPromises()
      check.resolve(undefined)
      expect(await checked).toEqual({
        valid: false,
        issues: [{ message: 'Bad: one', path: [{ key: 'rows' }, 1, 'url'] }],
      })

      // The only wrong row is removed: there is still no valid output.
      check = createDeferred()
      const removed = form.validate()
      values.rows.splice(1, 1)
      await flushPromises()
      check.resolve(undefined)
      expect(await removed).toMatchObject({ valid: false })
      expect(errorPaths(form)).toEqual([])
      wrapper.unmount()
    })

    it('notices edits of a row that moved to an index no field has used', async () => {
      const { form, wrapper, values, checks } = mountList(
        [row('https://used')],
        {},
      )
      form.setFieldErrors('rows.0.url', ['Already in use.'])
      values.rows.unshift(row('https://zero'))
      await flushPromises()
      expect(errorPaths(form)).toEqual(['rows.1.url'])
      expect(checks()).toBe(0)

      const [, moved] = values.rows
      if (moved) moved.url = 'https://free'
      await flushPromises()
      expect(checks()).toBe(1)
      expect(errorPaths(form)).toEqual([])
      expect(form.isFieldDirty('rows.1.url')).toBe(true)
      expect(form.isFieldDirty('rows.0.url')).toBe(false)
      wrapper.unmount()
    })
  })

  it('recovers from validator rejections while preserving the submit lock during background rejections', async () => {
    let mode: 'reject' | 'resolve' = 'reject'
    const saveDeferred = createDeferred<undefined>()
    let backgroundDeferred: Deferred<
      StandardSchemaV1.Result<{ email: string }>
    > | null = null

    const schema: StandardSchemaV1<{ email: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate() {
          if (backgroundDeferred) {
            return backgroundDeferred.promise
          }
          if (mode === 'reject') {
            return Promise.reject(new Error('RPC timeout'))
          }
          return { value: { email: 'ada@example.com' } }
        },
      },
    }
    const values = reactive({ email: 'ada@example.com' })
    const onSubmit = vi.fn(() => saveDeferred.promise)

    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values, validateOn: 'change', onSubmit }),
    )

    // 1. Active submit validation rejects -> flags reset and onSubmit skipped.
    await expect(form.submit()).rejects.toThrow('RPC timeout')
    expect(form.isValidating.value).toBe(false)
    expect(form.isSubmitting.value).toBe(false)
    expect(onSubmit).not.toHaveBeenCalled()

    // 2. Active save + rejecting background change validation preserves submit lock.
    mode = 'resolve'
    const submitPromise = form.submit()
    await nextTick()
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(form.isSubmitting.value).toBe(true)

    backgroundDeferred = createDeferred()
    const bgPromise = form.validateField('email')
    expect(form.isValidating.value).toBe(true)
    backgroundDeferred.reject(new Error('Background check failed'))
    await expect(bgPromise).rejects.toThrow('Background check failed')

    expect(form.isValidating.value).toBe(false)
    expect(form.isSubmitting.value).toBe(true)
    expect(await form.submit()).toEqual({ status: 'ignored' })
    expect(form.submitCount.value).toBe(2)
    expect(onSubmit).toHaveBeenCalledOnce()

    saveDeferred.resolve(undefined)
    const res = await submitPromise
    expect(res).toEqual({
      status: 'submitted',
      output: { email: 'ada@example.com' },
    })
    expect(form.isSubmitting.value).toBe(false)
    wrapper.unmount()
  })

  it('passes schemaOptions verbatim and supports clearErrors, setFieldErrors, and setFormErrors', async () => {
    // Typed with the two-argument `validate` signature so the spy records the
    // schemaOptions argument the test asserts on.
    const validateSpy = vi.fn<
      StandardSchemaV1.Props<{ name: string }>['validate']
    >((raw) => ({ value: raw as { name: string } }))
    const schema: StandardSchemaV1<{ name: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: validateSpy,
      },
    }
    const schemaOptions = ref<StandardSchemaV1.Options>({
      libraryOptions: { abortEarly: false },
    })
    const values = reactive({ name: 'Ada' })

    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values, schemaOptions }),
    )

    await form.submit()
    expect(validateSpy).toHaveBeenCalledWith(values, schemaOptions.value)

    form.setFieldErrors('name', ['Already taken'])
    form.setFormErrors(['Save failed'])
    expect(form.isFieldInvalid('name')).toBe(true)
    expect(form.formErrors.value).toEqual(['Save failed'])

    form.clearErrors('name')
    expect(form.isFieldInvalid('name')).toBe(false)
    expect(form.formErrors.value).toEqual(['Save failed'])

    form.clearErrors()
    expect(form.issues.value).toEqual([])
    expect(form.isValid.value).toBe(true)
    wrapper.unmount()
  })

  it('clears isValidating and isPending when clearErrors() cancels pending validation while preserving active submit locks', async () => {
    const deferreds: Deferred<StandardSchemaV1.Result<{ email: string }>>[] = []
    let syncValid = false
    const saveDeferred = createDeferred<undefined>()

    const schema: StandardSchemaV1<{ email: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate() {
          if (syncValid) {
            return { value: { email: 'ada@example.com' } }
          }
          const d = createDeferred<StandardSchemaV1.Result<{ email: string }>>()
          deferreds.push(d)
          return d.promise
        },
      },
    }
    const values = reactive({ email: 'ada@example.com' })
    const onSubmit = vi.fn(() => saveDeferred.promise)

    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values, onSubmit }),
    )

    // 1. Standalone async validation cancelled by clearErrors(), followed by stale resolution.
    const pendingResolve = form.validateField('email')
    expect(form.isValidating.value).toBe(true)
    expect(form.isPending.value).toBe(true)

    form.clearErrors()
    expect(form.isValidating.value).toBe(false)
    expect(form.isPending.value).toBe(false)

    deferreds[0]?.resolve({
      issues: [{ message: 'Stale error', path: ['email'] }],
    })
    expect(await pendingResolve).toEqual([])
    expect(form.isValidating.value).toBe(false)
    expect(form.isPending.value).toBe(false)
    expect(form.fieldErrors.value).toEqual({})

    // 2. Standalone async validation cancelled by clearErrors(), followed by stale rejection.
    const pendingReject = form.validate()
    expect(form.isValidating.value).toBe(true)
    expect(form.isPending.value).toBe(true)

    form.clearErrors()
    expect(form.isValidating.value).toBe(false)
    expect(form.isPending.value).toBe(false)

    deferreds[1]?.reject(new Error('Stale network failure'))
    expect(await pendingReject).toEqual({ valid: false, issues: [] })
    expect(form.isValidating.value).toBe(false)
    expect(form.isPending.value).toBe(false)

    // 3. Active async submit lock is preserved when clearErrors() cancels a concurrent background validation.
    syncValid = true
    const submitPromise = form.submit()
    await nextTick()
    expect(form.isSubmitting.value).toBe(true)
    expect(form.isPending.value).toBe(true)

    syncValid = false
    const bgValidation = form.validateField('email')
    expect(form.isValidating.value).toBe(true)
    expect(form.isSubmitting.value).toBe(true)

    form.clearErrors()
    expect(form.isValidating.value).toBe(false)
    expect(form.isSubmitting.value).toBe(true)
    expect(form.isPending.value).toBe(true)
    expect(await form.submit()).toEqual({ status: 'ignored' })

    deferreds[2]?.resolve({
      issues: [{ message: 'Stale bg error', path: ['email'] }],
    })
    expect(await bgValidation).toEqual([])
    expect(form.isValidating.value).toBe(false)
    expect(form.isSubmitting.value).toBe(true)

    saveDeferred.resolve(undefined)
    expect(await submitPromise).toEqual({
      status: 'submitted',
      output: { email: 'ada@example.com' },
    })
    expect(form.isSubmitting.value).toBe(false)
    expect(form.isPending.value).toBe(false)
    wrapper.unmount()
  })

  it('tracks shallow in-place array mutations for empty and populated fields without deep-watching nested items', async () => {
    interface ArrayValues {
      tags: string[]
      items: { nested: { count: number } }[]
    }

    const validateSpy = vi.fn((raw: unknown) => {
      const data = raw as ArrayValues
      const issues: StandardSchemaV1.Issue[] = []
      if (data.tags.length === 0) {
        issues.push({ message: 'Select at least one tag.', path: ['tags'] })
      }
      if (data.items.length === 0) {
        issues.push({ message: 'Add at least one item.', path: ['items'] })
      }
      return issues.length > 0 ? { issues } : { value: data }
    })

    const schema: StandardSchemaV1<ArrayValues> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: validateSpy,
      },
    }

    // 1. Empty array field: submit -> invalid, then push() / splice() marks dirty and revalidates.
    // Populate `items` past AUTO_DISCOVER_MAX_KEYS_PER_OBJECT (32) so only `'items'` is tracked.
    const values = reactive<ArrayValues>({
      tags: [],
      items: Array.from({ length: 33 }, (_, count) => ({ nested: { count } })),
    })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    const submitRes = await form.submit()
    expect(submitRes.status).toBe('invalid')
    expect(form.getFieldErrors('tags')).toEqual(['Select at least one tag.'])
    expect(form.isDirty.value).toBe(false)
    expect(form.isFieldDirty('tags')).toBe(false)
    validateSpy.mockClear()

    values.tags.push('vue')
    await nextTick()
    expect(form.isDirty.value).toBe(true)
    expect(form.isFieldDirty('tags')).toBe(true)
    expect(validateSpy).toHaveBeenCalledOnce()
    expect(form.getFieldErrors('tags')).toEqual([])

    // In-place splice back to empty revalidates and restores the error.
    values.tags.splice(0, 1)
    await nextTick()
    expect(validateSpy).toHaveBeenCalledTimes(2)
    expect(form.getFieldErrors('tags')).toEqual(['Select at least one tag.'])

    // Mutating a nested property inside an array item without changing membership must NOT trigger 'items'.
    validateSpy.mockClear()
    const firstItem = values.items[0]
    expect(firstItem).toBeDefined()
    if (firstItem) {
      firstItem.nested.count = 999
    }
    await nextTick()
    expect(form.isFieldDirty('items')).toBe(false)
    expect(validateSpy).not.toHaveBeenCalled()

    // Pushing a new item DOES trigger 'items'.
    values.items.push({ nested: { count: 33 } })
    await nextTick()
    expect(form.isFieldDirty('items')).toBe(true)
    expect(validateSpy).toHaveBeenCalledOnce()
    wrapper.unmount()

    // 2. Replacing a parent ref while preserving the same array reference does not falsely dirty the array field.
    const refValues = ref<{ name: string; tags: string[] }>({
      name: 'Ada',
      tags: ['a'],
    })
    const simpleSchema: StandardSchemaV1<{ name: string; tags: string[] }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: (raw) => ({
          value: raw as { name: string; tags: string[] },
        }),
      },
    }
    const { form: refForm, wrapper: refWrapper } = mountComposable(() =>
      useGhostForm({ schema: simpleSchema, values: refValues }),
    )
    expect(refForm.isFieldDirty('tags')).toBe(false)
    refValues.value = { ...refValues.value, name: 'Grace' }
    await nextTick()
    expect(refForm.isFieldDirty('name')).toBe(true)
    expect(refForm.isFieldDirty('tags')).toBe(false)
    refWrapper.unmount()
  })

  it('excludes inherited Object.prototype properties from issue buckets and field error lookups', async () => {
    let returnIssues = true
    const schema: StandardSchemaV1<Record<string, string>> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate(raw) {
          if (!returnIssues) {
            return { value: raw as Record<string, string> }
          }
          return {
            issues: [
              { message: 'Constructor error 1', path: ['constructor'] },
              { message: 'Constructor error 2', path: ['constructor'] },
              { message: 'ToString error', path: ['toString'] },
              { message: 'Proto error', path: ['__proto__'] },
            ],
          }
        },
      },
    }
    const values = reactive<Record<string, string>>({})
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    // Before validation: inherited prototype keys must not look invalid or return Object.prototype functions.
    expect(form.isFieldInvalid('constructor')).toBe(false)
    expect(form.getFieldErrors('constructor')).toEqual([])
    expect(form.getFieldIssues('constructor')).toEqual([])
    expect(form.isFieldInvalid('toString')).toBe(false)
    expect(form.getFieldErrors('toString')).toEqual([])
    expect(Object.hasOwn(form.fieldErrors.value, 'constructor')).toBe(false)
    expect(Reflect.get(form.fieldErrors.value, 'constructor')).toBeUndefined()

    // Submit with prototype-named issue paths must succeed without throwing or leaving isSubmitting stuck.
    const invalidResult = await form.submit()
    expect(invalidResult.status).toBe('invalid')
    expect(form.isSubmitting.value).toBe(false)
    expect(form.isFieldInvalid('constructor')).toBe(true)
    expect(form.getFieldErrors('constructor')).toEqual([
      'Constructor error 1',
      'Constructor error 2',
    ])
    expect(form.getFieldErrors('toString')).toEqual(['ToString error'])
    expect(form.getFieldErrors('__proto__')).toEqual(['Proto error'])
    expect(form.getFieldIssues('constructor')).toHaveLength(2)

    form.clearErrors('constructor')
    expect(form.isFieldInvalid('constructor')).toBe(false)
    expect(form.getFieldErrors('toString')).toEqual(['ToString error'])

    form.setFieldErrors('toString', ['Manual toString error'])
    expect(form.getFieldErrors('toString')).toEqual(['Manual toString error'])

    returnIssues = false
    const validFieldIssues = await form.validateField('constructor')
    expect(validFieldIssues).toEqual([])
    expect(form.isFieldInvalid('constructor')).toBe(false)
    wrapper.unmount()
  })
})

describe('useGhostForm validateFields', () => {
  interface Guest {
    name: string
  }
  interface Booking {
    name: string
    email: string
    note: string
    guests: Guest[]
  }

  function bookingIssues(data: Booking): StandardSchemaV1.Issue[] {
    const issues: StandardSchemaV1.Issue[] = []
    if (!data.name.trim())
      issues.push({ message: 'Enter a name.', path: ['name'] })
    if (!data.email.includes('@')) {
      issues.push({ message: 'Enter an email.', path: [{ key: 'email' }] })
    }
    if (data.note.length > 5)
      issues.push({ message: 'Shorten the note.', path: ['note'] })
    data.guests.forEach((guest, index) => {
      if (!guest.name.trim()) {
        issues.push({
          message: 'Name the guest.',
          path: ['guests', index, 'name'],
        })
      }
    })
    if (data.guests.length > 3) issues.push({ message: 'Too many guests.' })
    return issues
  }

  /** Counts passes; `async` queues each pass until the test settles it. */
  function createBookingSchema(mode: { async: boolean }) {
    const pending: {
      values: Booking
      settle(): void
      settleWith(result: StandardSchemaV1.Result<Booking>): void
    }[] = []
    let calls = 0
    const schema: StandardSchemaV1<Booking, Booking> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate(raw) {
          calls += 1
          const snapshot = JSON.parse(JSON.stringify(raw)) as Booking
          const result = (): StandardSchemaV1.Result<Booking> => {
            const issues = bookingIssues(snapshot)
            return issues.length > 0 ? { issues } : { value: snapshot }
          }
          if (!mode.async) return result()
          const deferred = createDeferred<StandardSchemaV1.Result<Booking>>()
          pending.push({
            values: snapshot,
            settle: () => {
              deferred.resolve(result())
            },
            settleWith: (value) => {
              deferred.resolve(value)
            },
          })
          return deferred.promise
        },
      },
    }
    return { schema, pending, calls: () => calls }
  }

  function createValues(overrides: Partial<Booking> = {}): Booking {
    return reactive<Booking>({
      name: '',
      email: '',
      note: 'too long note',
      guests: [{ name: 'Ada' }, { name: '' }],
      ...overrides,
    })
  }

  it('checks a step in one schema pass and reveals only its paths', async () => {
    const { schema, calls } = createBookingSchema({ async: false })
    const values = createValues({
      guests: [{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }],
    })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    const result = await form.validateFields(['name', 'email'])

    expect(calls()).toBe(1)
    expect(result).toEqual({
      status: 'invalid',
      issues: [
        { message: 'Enter a name.', path: ['name'] },
        { message: 'Enter an email.', path: [{ key: 'email' }] },
      ],
    })
    // The note and the form-level issue are outside the step.
    expect(form.fieldErrors.value).toEqual({
      name: ['Enter a name.'],
      email: ['Enter an email.'],
    })
    expect(form.formErrors.value).toEqual([])
    expect(form.hasSubmitted.value).toBe(false)
    expect(form.submitCount.value).toBe(0)
    wrapper.unmount()
  })

  it('covers the paths below a path and resolves an empty step without a pass', async () => {
    const { schema, calls } = createBookingSchema({ async: false })
    const values = createValues({ name: 'Ada', email: 'a@b.c' })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    expect(await form.validateFields([])).toEqual({ status: 'valid' })
    expect(calls()).toBe(0)

    const result = await form.validateFields(['guests'])
    expect(result.status).toBe('invalid')
    expect(form.getFieldError('guests.1.name')).toBe('Name the guest.')
    expect(form.isFieldInvalid('note')).toBe(false)

    values.guests[1] = { name: 'Grace' }
    expect(await form.validateFields(['name', 'email', 'guests'])).toEqual({
      status: 'valid',
    })
    expect(form.isFieldInvalid('guests.1.name')).toBe(false)
    wrapper.unmount()
  })

  it('waits for a check that an edit started instead of reporting an overtaken pass', async () => {
    const mode = { async: true }
    const { schema, pending } = createBookingSchema(mode)
    const values = createValues({ name: 'Ada', email: 'a@b.c' })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    const result = form.validateFields(['name'])
    values.name = ''
    await nextTick()
    expect(pending).toHaveLength(2)

    // The older pass says valid and resolves first: it no longer answers.
    pending[0]?.settle()
    await flushPromises()
    let settled = false
    void result.then(() => (settled = true))
    await flushPromises()
    expect(settled).toBe(false)

    pending[1]?.settle()
    expect(await result).toEqual({
      status: 'invalid',
      issues: [{ message: 'Enter a name.', path: ['name'] }],
    })
    expect(form.getFieldError('name')).toBe('Enter a name.')
    wrapper.unmount()
  })

  it('reports the newest answer when results arrive in reverse order', async () => {
    const { schema, pending } = createBookingSchema({ async: true })
    const values = createValues({ name: '', email: 'a@b.c' })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    const result = form.validateFields(['name'])
    values.name = 'Ada'
    await nextTick()
    expect(pending).toHaveLength(2)

    pending[1]?.settle()
    await flushPromises()
    pending[0]?.settle()
    expect(await result).toEqual({ status: 'valid' })
    expect(form.isFieldInvalid('name')).toBe(false)
    wrapper.unmount()
  })

  it('coalesces rapid edits into one check and answers for the last value', async () => {
    const { schema, pending, calls } = createBookingSchema({ async: true })
    const values = createValues({ name: 'Ada', email: 'a@b.c' })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    const result = form.validateFields(['name', 'email'])
    values.name = 'A'
    values.name = ''
    values.email = 'nope'
    await nextTick()
    expect(calls()).toBe(2)

    pending[1]?.settle()
    pending[0]?.settle()
    const answer = await result
    expect(answer.status).toBe('invalid')
    expect(
      answer.status === 'invalid' &&
        answer.issues.map((issue) => issue.message),
    ).toEqual(['Enter a name.', 'Enter an email.'])
    wrapper.unmount()
  })

  it('is superseded by a later validateFields, validate, submit, reset or unmount', async () => {
    const { schema, pending } = createBookingSchema({ async: true })
    const values = createValues()
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    const first = form.validateFields(['name'])
    const second = form.validateFields(['name'])
    pending[1]?.settle()
    pending[0]?.settle()
    expect(await first).toEqual({ status: 'superseded' })
    expect((await second).status).toBe('invalid')

    const beforeValidate = form.validateFields(['email'])
    const full = form.validate()
    pending[3]?.settle()
    pending[2]?.settle()
    expect(await beforeValidate).toEqual({ status: 'superseded' })
    expect((await full).valid).toBe(false)

    const beforeSubmit = form.validateFields(['email'])
    const submitted = form.submit()
    pending[5]?.settle()
    pending[4]?.settle()
    expect(await beforeSubmit).toEqual({ status: 'superseded' })
    expect((await submitted).status).toBe('invalid')

    form.reset()
    const beforeReset = form.validateFields(['name', 'email'])
    form.reset()
    pending[6]?.settle()
    expect(await beforeReset).toEqual({ status: 'superseded' })
    // A late result after reset leaves no state behind.
    expect(form.fieldErrors.value).toEqual({})
    expect(form.isValidating.value).toBe(false)

    const beforeUnmount = form.validateFields(['name'])
    wrapper.unmount()
    pending[7]?.settle()
    expect(await beforeUnmount).toEqual({ status: 'superseded' })
  })

  it('asks again when clearErrors() discards the running check', async () => {
    const { schema, pending, calls } = createBookingSchema({ async: true })
    const values = createValues({ name: '' })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    const result = form.validateFields(['name'])
    form.clearErrors()
    pending[0]?.settle()
    await flushPromises()
    expect(calls()).toBe(2)
    pending[1]?.settle()
    expect((await result).status).toBe('invalid')
    expect(form.getFieldError('name')).toBe('Enter a name.')
    wrapper.unmount()
  })

  it('drops app errors on its own paths only and keeps the others', async () => {
    const { schema } = createBookingSchema({ async: false })
    const values = createValues({ name: 'Ada', email: 'a@b.c' })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    form.setFieldErrors('name', ['Name is reserved.'])
    form.setFieldErrors('email', ['Email is taken.'])
    form.setFieldErrors('guests.0.name', ['Guest is banned.'])

    expect(await form.validateFields(['name'])).toEqual({ status: 'valid' })
    expect(form.isFieldInvalid('name')).toBe(false)
    expect(form.getFieldError('email')).toBe('Email is taken.')
    expect(form.getFieldError('guests.0.name')).toBe('Guest is banned.')

    // A parent path covers the row below it.
    const guests = await form.validateFields(['guests'])
    expect(guests.status).toBe('invalid')
    expect(form.getFieldErrors('guests.0.name')).toEqual([])
    expect(form.getFieldError('guests.1.name')).toBe('Name the guest.')
    wrapper.unmount()
  })

  it('follows a row that moves while the check runs', async () => {
    const { schema, pending } = createBookingSchema({ async: true })
    const values = createValues({ name: 'Ada', email: 'a@b.c' })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values, revalidateOn: 'submit' }),
    )

    const result = form.validateFields(['guests.1.name'])
    values.guests.reverse()
    await nextTick()
    expect(pending).toHaveLength(1)
    pending[0]?.settle()

    expect(await result).toEqual({
      status: 'invalid',
      issues: [{ message: 'Name the guest.', path: ['guests', 0, 'name'] }],
    })
    expect(form.getFieldError('guests.0.name')).toBe('Name the guest.')
    expect(form.isFieldInvalid('guests.1.name')).toBe(false)
    wrapper.unmount()
  })

  it('re-checks an edit below a step path, also of a field that had no issue', async () => {
    const { schema, pending } = createBookingSchema({ async: true })
    const values = createValues({
      name: 'Ada',
      email: 'a@b.c',
      guests: [{ name: 'Ada' }, { name: 'Grace' }],
    })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    const [ada, grace] = values.guests
    const result = form.validateFields(['guests'])
    // A nested edit keeps the array and its items, yet it must start a check.
    if (ada) ada.name = ''
    await nextTick()
    expect(pending).toHaveLength(2)
    pending[0]?.settle()
    pending[1]?.settle()
    expect((await result).status).toBe('invalid')
    expect(form.getFieldError('guests.0.name')).toBe('Name the guest.')

    // After the answer, an edit of another row below the path still re-checks.
    if (grace) grace.name = ''
    await nextTick()
    expect(pending).toHaveLength(3)
    pending[2]?.settle()
    await flushPromises()
    expect(form.getFieldError('guests.1.name')).toBe('Name the guest.')
    wrapper.unmount()
  })

  it('does not let a step that a reset superseded reveal errors in a later check', async () => {
    const { schema, pending } = createBookingSchema({ async: true })
    const values = createValues({ name: '', email: '' })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    const first = form.validateFields(['name'])
    form.reset()
    const second = form.validateFields(['email'])
    pending[1]?.settle()
    expect((await second).status).toBe('invalid')
    expect(form.getFieldError('email')).toBe('Enter an email.')
    expect(form.isFieldInvalid('name')).toBe(false)

    pending[0]?.settle()
    expect(await first).toEqual({ status: 'superseded' })
    expect(form.isFieldInvalid('name')).toBe(false)

    // The same holds when a later step check, not a reset, supersedes it.
    form.reset()
    const older = form.validateFields(['name'])
    const newer = form.validateFields(['email'])
    pending[3]?.settle()
    expect((await newer).status).toBe('invalid')
    expect(form.isFieldInvalid('name')).toBe(false)
    pending[2]?.settle()
    expect(await older).toEqual({ status: 'superseded' })
    expect(form.isFieldInvalid('name')).toBe(false)
    wrapper.unmount()
  })

  it('answers from the replacement check without waiting for a stale schema call', async () => {
    const { schema, pending } = createBookingSchema({ async: true })
    const values = createValues({ name: 'Ada', email: 'a@b.c' })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    // The first call never settles, like a request that hangs.
    const edited = form.validateFields(['name'])
    values.name = ''
    await nextTick()
    pending[1]?.settle()
    expect(await edited).toEqual({
      status: 'invalid',
      issues: [{ message: 'Enter a name.', path: ['name'] }],
    })

    const cancelled = form.validateFields(['email'])
    form.reset()
    expect(await cancelled).toEqual({ status: 'superseded' })

    const unmounted = form.validateFields(['email'])
    wrapper.unmount()
    expect(await unmounted).toEqual({ status: 'superseded' })
    expect(pending.slice(2)).toHaveLength(2)
  })

  it('keeps field state through edits and reset after a failed step', async () => {
    const { schema } = createBookingSchema({ async: false })
    const values = createValues({ email: 'a@b.c' })
    const { form, wrapper } = mountComposable(() =>
      useGhostForm({ schema, values }),
    )

    expect((await form.validateFields(['name', 'email'])).status).toBe(
      'invalid',
    )
    expect(form.getFieldError('name')).toBe('Enter a name.')
    expect(form.isFieldInvalid('email')).toBe(false)

    // The revealed field re-checks on edit, as after validateField.
    values.email = 'broken'
    await flushPromises()
    expect(form.getFieldError('email')).toBe('Enter an email.')
    expect(form.isFieldDirty('email')).toBe(true)
    values.name = 'Ada'
    await flushPromises()
    expect(form.isFieldInvalid('name')).toBe(false)

    form.reset()
    values.name = ''
    values.email = 'a@b.c'
    await flushPromises()
    expect(form.fieldErrors.value).toEqual({})
    values.email = 'broken again'
    await flushPromises()
    // Reset hid the step again: an edit alone reveals nothing before a submit.
    expect(form.isFieldInvalid('email')).toBe(false)
    expect(form.isFieldDirty('email')).toBe(true)
    wrapper.unmount()
  })
})
