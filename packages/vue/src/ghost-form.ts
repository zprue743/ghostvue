import type {
  ComponentPublicInstance,
  ComputedRef,
  InjectionKey,
  MaybeRefOrGetter,
  Ref,
} from 'vue'

/**
 * Standard Schema v1 structural interface (`~standard`), compatible with Zod,
 * Valibot, ArkType, Yup, and plain inline validators without a runtime
 * dependency.
 */
export interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly '~standard': StandardSchemaV1.Props<Input, Output>
}

// eslint-disable-next-line @typescript-eslint/no-namespace -- Standard Schema v1 exposes companion types under a merged namespace.
export declare namespace StandardSchemaV1 {
  export interface Props<Input = unknown, Output = Input> {
    readonly version: 1
    readonly vendor: string
    readonly validate: (
      value: unknown,
      options?: Options,
    ) => Result<Output> | Promise<Result<Output>>
    readonly types?: Types<Input, Output> | undefined
  }

  export interface Options {
    readonly libraryOptions?: Record<string, unknown> | undefined
  }

  export type Result<Output> = SuccessResult<Output> | FailureResult

  export interface SuccessResult<Output> {
    readonly value: Output
    readonly issues?: undefined
  }

  export interface FailureResult {
    readonly issues: readonly Issue[]
  }

  export interface Issue {
    readonly message: string
    readonly path?: readonly (PropertyKey | PathSegment)[] | undefined
  }

  export interface PathSegment {
    readonly key: PropertyKey
  }

  export interface Types<Input = unknown, Output = Input> {
    readonly input: Input
    readonly output: Output
  }

  export type InferInput<Schema extends StandardSchemaV1> = NonNullable<
    Schema['~standard']['types']
  >['input']

  export type InferOutput<Schema extends StandardSchemaV1> = NonNullable<
    Schema['~standard']['types']
  >['output']
}

/** Validation timing trigger for {@link GhostForm} and {@link useGhostForm}. */
export type GhostFormValidateTrigger = 'submit' | 'blur' | 'change'

/** Root `data-state` values exposed by {@link GhostForm}. */
export type GhostFormDataState = 'submitting' | 'validating' | 'invalid'

type IsAny<T> = 0 extends 1 & T ? true : false

type IsUnknown<T> =
  IsAny<T> extends true
    ? false
    : unknown extends T
      ? [keyof T] extends [never]
        ? true
        : false
      : false

type GhostFormTerminalValue =
  | string
  | number
  | boolean
  | bigint
  | symbol
  | null
  | undefined
  | Date
  | URL
  | RegExp
  | File
  | Blob
  | Map<unknown, unknown>
  | Set<unknown>
  | ((...args: never[]) => unknown)

type GhostFormFieldPathDepth<
  T,
  Depth extends readonly unknown[],
> = Depth['length'] extends 4
  ? never
  : T extends GhostFormTerminalValue
    ? never
    : T extends readonly (infer E)[]
      ? | `${number}`
        | (E extends GhostFormTerminalValue
            ? never
            : `${number}.${GhostFormFieldPathDepth<E, [...Depth, unknown]>}`)
      : string extends keyof T
        ? string
        : {
            [K in keyof T & string]: NonNullable<
              T[K]
            > extends GhostFormTerminalValue
              ? K
              : NonNullable<T[K]> extends readonly (infer E)[]
                ? | K
                  | `${K}.${number}`
                  | (E extends GhostFormTerminalValue
                      ? never
                      : `${K}.${number}.${GhostFormFieldPathDepth<E, [...Depth, unknown]>}`)
                : string extends keyof NonNullable<T[K]>
                  ? K | `${K}.${string}`
                  : | K
                    | `${K}.${GhostFormFieldPathDepth<NonNullable<T[K]>, [...Depth, unknown]>}`
          }[keyof T & string]

/**
 * Bounded-depth (4 levels) canonical dot-path helper for nested objects and
 * arrays in `TValues`. Widens to `string` for `unknown` or index-signature
 * records.
 */
export type GhostFormFieldPath<TValues> =
  IsAny<TValues> extends true
    ? string
    : IsUnknown<TValues> extends true
      ? string
      : string extends keyof TValues
        ? string
        : [GhostFormFieldPathDepth<NonNullable<TValues>, []>] extends [never]
          ? string
          : GhostFormFieldPathDepth<NonNullable<TValues>, []>

/** Payload delivered to `@submit` and `onSubmit` when validation succeeds. */
export interface GhostFormSubmitPayload<TOutput, TValues> {
  /**
   * Validated and transformed schema output
   * (`StandardSchemaV1.InferOutput<TSchema>`), or `values` without a schema.
   */
  readonly output: TOutput
  /** Snapshot reference to the consumer `values` passed into validation. */
  readonly values: TValues
  /** Originating native `SubmitEvent` when triggered from `<form>`, or `null` for `submit()`. */
  readonly event: SubmitEvent | null
  /**
   * Registers an asynchronous post-validation mutation on `<GhostForm>`
   * `@submit` listeners so `isSubmitting`, `isPending`, `aria-busy`, and
   * duplicate-submit protection remain active until `promise` settles. With
   * several promises they stay active until every one settles, even after one
   * rejects; `submit()` then rejects with the first failure.
   */
  readonly waitUntil: (promise: PromiseLike<unknown>) => void
  /**
   * Imperative server-error helper scoped to the active form submission. Does
   * nothing once the value at `path` differs from the one submitted, or its
   * list row was removed, so a late response never describes a value the user
   * already replaced. `path` is the one at the time of the submit: when the row
   * only moved since, the error goes to its new place.
   */
  readonly setFieldErrors: (
    path: GhostFormFieldPath<TValues> | (string & {}),
    messages: readonly string[],
  ) => void
  /** Imperative form-level error helper scoped to the active form submission. */
  readonly setFormErrors: (messages: readonly string[]) => void
  /** Resets errors, tracking state, and pending epochs. */
  readonly reset: () => void
}

/** Payload delivered to `@invalid` and `onInvalid` when submit validation fails. */
export interface GhostFormInvalidPayload<TValues> {
  /** All issues returned by the schema for this validation pass, in vendor order. */
  readonly issues: readonly StandardSchemaV1.Issue[]
  /** Visible field-scoped error messages keyed by canonical dot-path. */
  readonly fieldErrors: Readonly<Record<string, readonly string[]>>
  /** Visible form-level error messages (empty/missing or symbol path). */
  readonly formErrors: readonly string[]
  readonly values: TValues
  readonly event: SubmitEvent | null
}

/** Result returned by `submit()`. */
export type GhostFormSubmitResult<TOutput> =
  | { readonly status: 'submitted'; readonly output: TOutput }
  | {
      readonly status: 'invalid'
      readonly issues: readonly StandardSchemaV1.Issue[]
    }
  | { readonly status: 'aborted' }
  | { readonly status: 'ignored' }

/** Result returned by `validate()`. */
export interface GhostFormValidateResult<TOutput> {
  readonly valid: boolean
  readonly output?: TOutput
  readonly issues: readonly StandardSchemaV1.Issue[]
}

/**
 * Result returned by `validateFields()`. `superseded` means a later `submit()`,
 * `validate()` or `validateFields()`, a `reset()` or an unmount made the
 * answer unnecessary. It never means valid.
 */
export type GhostFormValidateFieldsResult =
  | { readonly status: 'valid' }
  | {
      readonly status: 'invalid'
      /** Issues at the requested paths and below them, from the schema and the controls. */
      readonly issues: readonly StandardSchemaV1.Issue[]
    }
  | { readonly status: 'superseded' }

/** Options for `validateFields()`. */
export interface GhostFormValidateFieldsOptions {
  /** Focus the first invalid control among these fields. Default `false`. */
  readonly focusInvalid?: boolean
}

/** Escape-hatch bindings returned by `fieldProps(path)`. */
export interface GhostFormFieldBindings {
  readonly name: string
  readonly invalid: boolean
}

/** Root `<form>` attributes returned by `useGhostForm().formProps`. */
export interface GhostFormRootAttributes {
  ref: (el: Element | ComponentPublicInstance | null) => void
  class: 'ghost-form'
  novalidate: true | undefined
  'aria-busy'?: 'true' | undefined
  'data-part': 'root'
  'data-ghost-form': ''
  'data-state'?: GhostFormDataState | undefined
  onSubmit: (event: SubmitEvent) => void
  onReset: (event: Event) => void
}

/** Props for {@link GhostForm}. */
export interface GhostFormProps<
  TSchema extends StandardSchemaV1 = StandardSchemaV1,
  TValues = StandardSchemaV1.InferInput<TSchema>,
> {
  /**
   * Standard Schema v1 validator (`schema['~standard'].version === 1`). Without
   * one, `output` is `values` and the browser's rules apply. A form has a schema
   * for its whole life or none.
   */
  schema?: TSchema | undefined
  /** Consumer-owned input state passed to `schema['~standard'].validate`. */
  values: NoInfer<TValues>
  /**
   * Trigger that first reveals issues on an untouched field before the first submit.
   * @default 'submit'
   */
  validateOn?: GhostFormValidateTrigger
  /**
   * Trigger that re-validates a field once it has visible issues or after submit.
   * @default 'change'
   */
  revalidateOn?: GhostFormValidateTrigger
  /**
   * Sets HTML `novalidate` on `<form>`, which turns the browser's rules off. The
   * default is `true` with a `schema` and `false` without one.
   */
  novalidate?: boolean | undefined
  /**
   * Moves focus after DOM flush to the first focusable invalid control when submit fails.
   * @default true
   */
  focusInvalidOnSubmit?: boolean
  /** Optional seed issues partitioned synchronously at setup without calling `validate()`. */
  initialIssues?: readonly StandardSchemaV1.Issue[] | undefined
  /** Optional vendor options forwarded as the second argument to `validate()`. */
  schemaOptions?: StandardSchemaV1.Options | undefined
}

/** Events emitted by {@link GhostForm}. */
export interface GhostFormEmits<
  TSchema extends StandardSchemaV1 = StandardSchemaV1,
  TValues = StandardSchemaV1.InferInput<TSchema>,
> {
  /** Emitted when schema validation succeeds for an accepted submit attempt. */
  submit: [
    payload: GhostFormSubmitPayload<
      StandardSchemaV1.InferOutput<TSchema>,
      TValues
    >,
  ]
  /** Emitted when schema validation returns issues for an accepted submit attempt. */
  invalid: [payload: GhostFormInvalidPayload<TValues>]
  /** Emitted when a non-cancelled DOM reset or imperative `reset()` completes. */
  reset: [event: Event | null]
}

/** Scoped slot props exposed by {@link GhostForm}'s default slot. */
export interface GhostFormSlotProps<
  TSchema extends StandardSchemaV1 = StandardSchemaV1,
  TValues = StandardSchemaV1.InferInput<TSchema>,
> {
  /** Messages by field path, from the schema, the controls and `setFieldErrors`. */
  readonly fieldErrors: Readonly<Record<string, readonly string[]>>
  /** Messages that belong to no single field. */
  readonly formErrors: readonly string[]
  /** Issues of the last validation and of the controls. */
  readonly issues: readonly StandardSchemaV1.Issue[]
  /** No message is present. Also `true` before the first validation. */
  readonly isValid: boolean
  /** At least one field or form message is present. */
  readonly isInvalid: boolean
  /** A validation is running. */
  readonly isValidating: boolean
  /** A submit attempt is running: its validation or the `onSubmit` handler. */
  readonly isSubmitting: boolean
  /** Validation or submission is running. */
  readonly isPending: boolean
  /** Any value differs from its initial value. */
  readonly isDirty: boolean
  /** The form was submitted or validated since mount or reset. */
  readonly hasSubmitted: boolean
  /** Number of submit attempts since mount or reset. */
  readonly submitCount: number
  /** First message of a field, or `undefined`. */
  readonly getFieldError: (
    path: GhostFormFieldPath<TValues>,
  ) => string | undefined
  /** Every message of a field. */
  readonly getFieldErrors: (
    path: GhostFormFieldPath<TValues>,
  ) => readonly string[]
  /** Issues of a field, from the schema and its control. */
  readonly getFieldIssues: (
    path: GhostFormFieldPath<TValues>,
  ) => readonly StandardSchemaV1.Issue[]
  /** Whether a field has a message. */
  readonly isFieldInvalid: (path: GhostFormFieldPath<TValues>) => boolean
  /** Whether a field lost focus or was marked with `touchField`. */
  readonly isFieldTouched: (path: GhostFormFieldPath<TValues>) => boolean
  /** Whether a field's value differs from its initial value. */
  readonly isFieldDirty: (path: GhostFormFieldPath<TValues>) => boolean
  /** Bindings for the control of a field. */
  readonly fieldProps: (
    path: GhostFormFieldPath<TValues>,
  ) => GhostFormFieldBindings
  /** Validates every value. */
  readonly validate: () => Promise<
    GhostFormValidateResult<StandardSchemaV1.InferOutput<TSchema>>
  >
  /** Validates and returns the issues of one field. */
  readonly validateField: (
    path: GhostFormFieldPath<TValues>,
  ) => Promise<readonly StandardSchemaV1.Issue[]>
  /** Checks several fields, such as a wizard step, in one schema pass. */
  readonly validateFields: (
    paths: readonly GhostFormFieldPath<TValues>[],
    options?: GhostFormValidateFieldsOptions,
  ) => Promise<GhostFormValidateFieldsResult>
  /** Validates, then calls `onSubmit` or `onInvalid`. */
  readonly submit: (
    event?: SubmitEvent | null,
  ) => Promise<GhostFormSubmitResult<StandardSchemaV1.InferOutput<TSchema>>>
  /** Clears messages, touched and dirty state and calls `onReset`, where the app restores its values. */
  readonly reset: () => void
  /** Clears the messages of one field, or all of them. */
  readonly clearErrors: (path?: GhostFormFieldPath<TValues>) => void
  /** Shows messages from outside the schema on a field, such as a server's. */
  readonly setFieldErrors: (
    path: GhostFormFieldPath<TValues> | (string & {}),
    messages: readonly string[],
  ) => void
  /** Shows messages that belong to no single field. */
  readonly setFormErrors: (messages: readonly string[]) => void
  /** Marks a field as touched. */
  readonly touchField: (path: GhostFormFieldPath<TValues>) => void
  /** Reports that a field lost focus. */
  readonly blurField: (path: GhostFormFieldPath<TValues>) => void
}

/** Methods and DOM ref exposed by {@link GhostForm}. */
export interface GhostFormExposed<
  TSchema extends StandardSchemaV1 = StandardSchemaV1,
  TValues = StandardSchemaV1.InferInput<TSchema>,
> {
  /** The native `<form>` element, or `null` before mount and after unmount. */
  readonly element: HTMLFormElement | null
  /**
   * Runs full-form validation and, when valid, invokes `onSubmit` / emits
   * `submit`. Resolves with the attempt's outcome.
   */
  readonly submit: (
    event?: SubmitEvent | null,
  ) => Promise<GhostFormSubmitResult<StandardSchemaV1.InferOutput<TSchema>>>
  /**
   * Runs full-form validation immediately, reveals all paths and form errors,
   * and resolves with the outcome (without running `onSubmit`).
   */
  readonly validate: () => Promise<
    GhostFormValidateResult<StandardSchemaV1.InferOutput<TSchema>>
  >
  /**
   * Marks `path` revealed, runs schema validation, updates only revealed
   * paths, and resolves with `path`'s resulting issues.
   */
  readonly validateField: (
    path: GhostFormFieldPath<TValues>,
  ) => Promise<readonly StandardSchemaV1.Issue[]>
  /**
   * Runs the schema once for several paths (each covers the paths below it),
   * reveals and reports their issues only, and resolves with `valid`,
   * `invalid` or `superseded`. When an edit, a blur or `validateField()`
   * overtakes the check, it waits for that check's answer.
   */
  readonly validateFields: (
    paths: readonly GhostFormFieldPath<TValues>[],
    options?: GhostFormValidateFieldsOptions,
  ) => Promise<GhostFormValidateFieldsResult>
  /**
   * Synchronously aborts in-flight validation and submit work, clears
   * errors, touched and dirty state, `hasSubmitted`, and `submitCount`, then
   * emits `reset` with `null`.
   */
  readonly reset: () => void
  /**
   * Clears visible errors for `path`, or all field and form errors when
   * `path` is omitted. Clearing all also discards pending validation results.
   */
  readonly clearErrors: (path?: GhostFormFieldPath<TValues>) => void
  /**
   * Sets explicit field error messages (for example from a 422 API response)
   * and marks `path` revealed. They stay until a check runs after the value at
   * `path` changed, or an explicit check includes `path`. Empty `messages`
   * clears `path`.
   */
  readonly setFieldErrors: (
    path: GhostFormFieldPath<TValues> | (string & {}),
    messages: readonly string[],
  ) => void
  /**
   * Sets explicit form-level error messages (for example from a 409 or 500
   * API response). They stay until the next `submit()` or `validate()`. An
   * empty array clears `formErrors`.
   */
  readonly setFormErrors: (messages: readonly string[]) => void
}

/** Options for {@link useGhostForm}. */
export interface UseGhostFormOptions<
  TSchema extends StandardSchemaV1 = StandardSchemaV1,
  TValues = StandardSchemaV1.InferInput<TSchema>,
> {
  /**
   * Standard Schema v1 validator. Without one, `output` is `values` and the
   * browser's rules apply. A form has a schema for its whole life or none.
   */
  schema?: MaybeRefOrGetter<TSchema | undefined>
  values: MaybeRefOrGetter<NoInfer<TValues>>
  validateOn?: MaybeRefOrGetter<GhostFormValidateTrigger | undefined>
  revalidateOn?: MaybeRefOrGetter<GhostFormValidateTrigger | undefined>
  /**
   * Turns the browser's rules off. The default is `true` with a `schema` and
   * `false` without one.
   */
  novalidate?: MaybeRefOrGetter<boolean | undefined>
  focusInvalidOnSubmit?: MaybeRefOrGetter<boolean | undefined>
  initialIssues?: readonly StandardSchemaV1.Issue[] | undefined
  schemaOptions?: MaybeRefOrGetter<StandardSchemaV1.Options | undefined>
  /**
   * Provides `ghostFormContextKey` to descendant `GhostField` components when
   * called inside `setup()`. Disable when hosting multiple `useGhostForm`
   * instances in a single component setup scope without `<GhostForm>` wrappers.
   * @default true
   */
  provideContext?: boolean
  /** Called with the parsed values once validation passes. */
  onSubmit?: (
    payload: GhostFormSubmitPayload<
      StandardSchemaV1.InferOutput<TSchema>,
      TValues
    >,
  ) => unknown
  /** Called when a submit fails validation. */
  onInvalid?: (payload: GhostFormInvalidPayload<TValues>) => void
  /** Called after the form resets. */
  onReset?: (event: Event | null) => void
}

/** Reactive state, actions, and root attributes returned by {@link useGhostForm}. */
export interface UseGhostFormReturn<
  TSchema extends StandardSchemaV1 = StandardSchemaV1,
  TValues = StandardSchemaV1.InferInput<TSchema>,
> {
  readonly element: Ref<HTMLFormElement | null>
  /** Function ref for the form element. */
  readonly formRef: (el: Element | ComponentPublicInstance | null) => void
  /** Attributes and listeners for the form element. */
  readonly formProps: ComputedRef<GhostFormRootAttributes>
  readonly fieldErrors: ComputedRef<Readonly<Record<string, readonly string[]>>>
  readonly formErrors: ComputedRef<readonly string[]>
  readonly issues: ComputedRef<readonly StandardSchemaV1.Issue[]>
  readonly isValid: ComputedRef<boolean>
  readonly isInvalid: ComputedRef<boolean>
  readonly isValidating: ComputedRef<boolean>
  readonly isSubmitting: ComputedRef<boolean>
  readonly isPending: ComputedRef<boolean>
  readonly isDirty: ComputedRef<boolean>
  readonly hasSubmitted: ComputedRef<boolean>
  readonly submitCount: ComputedRef<number>
  readonly getFieldError: (
    path: GhostFormFieldPath<TValues>,
  ) => string | undefined
  readonly getFieldErrors: (
    path: GhostFormFieldPath<TValues>,
  ) => readonly string[]
  readonly getFieldIssues: (
    path: GhostFormFieldPath<TValues>,
  ) => readonly StandardSchemaV1.Issue[]
  readonly isFieldInvalid: (path: GhostFormFieldPath<TValues>) => boolean
  readonly isFieldTouched: (path: GhostFormFieldPath<TValues>) => boolean
  readonly isFieldDirty: (path: GhostFormFieldPath<TValues>) => boolean
  readonly fieldProps: (
    path: GhostFormFieldPath<TValues>,
  ) => GhostFormFieldBindings
  readonly validate: () => Promise<
    GhostFormValidateResult<StandardSchemaV1.InferOutput<TSchema>>
  >
  readonly validateField: (
    path: GhostFormFieldPath<TValues>,
  ) => Promise<readonly StandardSchemaV1.Issue[]>
  /** Checks several fields, such as a wizard step, in one schema pass. */
  readonly validateFields: (
    paths: readonly GhostFormFieldPath<TValues>[],
    options?: GhostFormValidateFieldsOptions,
  ) => Promise<GhostFormValidateFieldsResult>
  readonly submit: (
    event?: SubmitEvent | null,
  ) => Promise<GhostFormSubmitResult<StandardSchemaV1.InferOutput<TSchema>>>
  readonly reset: () => void
  readonly clearErrors: (path?: GhostFormFieldPath<TValues>) => void
  readonly setFieldErrors: (
    path: GhostFormFieldPath<TValues> | (string & {}),
    messages: readonly string[],
  ) => void
  readonly setFormErrors: (messages: readonly string[]) => void
  readonly touchField: (path: GhostFormFieldPath<TValues>) => void
  readonly blurField: (path: GhostFormFieldPath<TValues>) => void
}

/** Form context provided to descendant {@link GhostField} instances. */
export interface GhostFormContext {
  readonly isFieldInvalid: (path: string) => boolean
  readonly getFieldError: (path: string) => string | undefined
  readonly getFieldErrors: (path: string) => readonly string[]
  readonly isFieldTouched: (path: string) => boolean
  readonly isFieldDirty: (path: string) => boolean
  readonly registerField: (path: string) => () => void
  readonly blurField: (path: string) => void
}

export const ghostFormContextKey: InjectionKey<GhostFormContext> =
  Symbol('ghost-form')
