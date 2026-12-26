import type { StandardSchemaV1 as UpstreamStandardSchemaV1 } from '@standard-schema/spec'
import { reactive, ref } from 'vue'

import {
  useGhostForm,
  type StandardSchemaV1,
  type UseGhostFormOptions,
  type UseGhostFormReturn,
} from '../src'

import { markUsed } from './mark-used'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
type AssertAssignable<To, From extends To> = true

// Bidirectional structural equality against upstream @standard-schema/spec.
export type LocalToUpstream = AssertAssignable<
  UpstreamStandardSchemaV1<{ count: string }, { count: number }>,
  StandardSchemaV1<{ count: string }, { count: number }>
>
export type UpstreamToLocal = AssertAssignable<
  StandardSchemaV1<{ count: string }, { count: number }>,
  UpstreamStandardSchemaV1<{ count: string }, { count: number }>
>

interface SampleInput {
  count: string
  nested: {
    tags: { label: string }[]
  }
}

interface SampleOutput {
  count: number
  nested: {
    tags: { label: string }[]
  }
}

const schema: StandardSchemaV1<SampleInput, SampleOutput> = {
  '~standard': {
    version: 1,
    vendor: 'type-test',
    validate(raw) {
      const data = raw as SampleInput
      return {
        value: {
          count: Number(data.count),
          nested: data.nested,
        },
      }
    },
  },
}

const values = reactive<SampleInput>({
  count: '12',
  nested: { tags: [{ label: 'alpha' }] },
})

const form: UseGhostFormReturn<typeof schema, SampleInput> = useGhostForm({
  schema,
  values,
  onSubmit({ output, values: submittedValues }) {
    const num: number = output.count
    const rawCount: string = submittedValues.count
    // @ts-expect-error transformed output.count is number, not string
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    output.count.trim()
    markUsed(num)
    markUsed(rawCount)
  },
})

const e1: string | undefined = form.getFieldError('count')
const e2: string | undefined = form.getFieldError('nested.tags')
const e3: string | undefined = form.getFieldError('nested.tags.0')
const e4: string | undefined = form.getFieldError('nested.tags.0.label')
markUsed(e1, e2, e3, e4)

void form.validateField('nested.tags.0.label')

// @ts-expect-error invalid field path is rejected by GhostFormFieldPath<TValues>
form.getFieldError('nonExistentPath')

// @ts-expect-error invalid nested field path is rejected
void form.validateField('nested.wrong')

async function checkStep(): Promise<void> {
  const step = await form.validateFields(['count', 'nested.tags'], {
    focusInvalid: true,
  })
  if (step.status === 'invalid') {
    const issues: readonly StandardSchemaV1.Issue[] = step.issues
    markUsed(issues)
  }
  // @ts-expect-error only an invalid result carries issues
  markUsed(step.issues)
  const status: 'valid' | 'invalid' | 'superseded' = step.status
  markUsed(status)
  // @ts-expect-error step paths are checked by GhostFormFieldPath<TValues>
  await form.validateFields(['nested.wrong'])
}
void checkStep()

const schemaFree = useGhostForm({ values: reactive({ email: '', tags: [''] }) })
void schemaFree.validateFields(['email', 'tags.0'])
// @ts-expect-error step paths of a form without a schema come from its values
void schemaFree.validateFields(['phone'])

// @ts-expect-error values.count must be string (InferInput), not number
useGhostForm({
  schema,
  values: { count: 123, nested: { tags: [] } },
})

const badVersionSchema = {
  '~standard': {
    version: 2,
    vendor: 'bad',
    validate: () => ({ value: {} }),
  },
} as const

useGhostForm({
  // @ts-expect-error Standard Schema version must be 1
  schema: badVersionSchema,
  values: {},
})

// Without a schema, the output is the values, with their type.
interface NoteValues {
  title: string
  tags: { label: string }[]
}
const note = reactive<NoteValues>({ title: '', tags: [] })
const noteForm = useGhostForm({
  values: note,
  onSubmit({ output, setFieldErrors }) {
    const title: string = output.title
    // @ts-expect-error the output has the type of the values
    markUsed(output.missing)
    markUsed(title)
    setFieldErrors('tags.0.label', ['Taken.'])
  },
})
void noteForm.validateField('tags.0.label')
// @ts-expect-error invalid field path is rejected
void noteForm.validateField('missing')

const noteFromGetter = useGhostForm({ values: () => note })
void noteFromGetter.submit().then((result) => {
  if (result.status === 'submitted') markUsed(result.output.tags[0]?.label)
})
const noteRef = ref<NoteValues>({ title: '', tags: [] })
const noteFromRef = useGhostForm({ values: noteRef })
void noteFromRef.validate().then((result) => {
  const title: string | undefined = result.output?.title
  markUsed(title)
})

// A schema without type information still gives `unknown`.
declare const untypedSchema: StandardSchemaV1
useGhostForm({
  schema: untypedSchema,
  values: note,
  onSubmit({ output }) {
    // @ts-expect-error unknown output is not the type of the values
    markUsed(output.title)
  },
})

// Wrappers around the composable keep the type of their schema.
export function useAuditedForm<TSchema extends StandardSchemaV1>(
  options: UseGhostFormOptions<TSchema>,
): Promise<StandardSchemaV1.InferOutput<TSchema> | undefined> {
  return useGhostForm(options)
    .validate()
    .then((result) => result.output)
}
