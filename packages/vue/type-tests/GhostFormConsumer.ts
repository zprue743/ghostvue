import type { StandardSchemaV1 as UpstreamStandardSchemaV1 } from '@standard-schema/spec'
import { reactive } from 'vue'

import {
  useGhostForm,
  type StandardSchemaV1,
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

useGhostForm({
  schema,
  // @ts-expect-error values.count must be string (InferInput), not number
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
