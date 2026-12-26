import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, ref } from 'vue'

import type {
  GhostReasoningExposed,
  GhostReasoningStatus,
} from './ghost-reasoning'
import GhostReasoning from './GhostReasoning.vue'
import { useGhostReasoning } from './use-ghost-reasoning'

/* Rules R1 to R8 are in docs/components/reasoning-spec.md. */

const summary = () => h('p', 'Searched the docs')

function mountReasoning(props: Record<string, unknown> = {}) {
  return mount(GhostReasoning, {
    attachTo: document.body,
    props,
    slots: { default: summary },
  })
}

type Wrapper = ReturnType<typeof mountReasoning>

function expanded(wrapper: Wrapper): string | undefined {
  return wrapper.get('button').attributes('aria-expanded')
}

function emitted(wrapper: Wrapper): unknown[] {
  return (wrapper.emitted<[boolean]>('update:open') ?? []).map(
    ([value]) => value,
  )
}

const setStatus = (wrapper: Wrapper, status: GhostReasoningStatus) =>
  wrapper.setProps({ status })

afterEach(() => {
  document.body.innerHTML = ''
})

describe('GhostReasoning first state (R1)', () => {
  it.each([
    ['streaming', 'true'],
    ['complete', 'false'],
  ])(
    'starts for %s with aria-expanded %s and emits nothing',
    (status, open) => {
      const wrapper = mountReasoning({ status })
      expect(expanded(wrapper)).toBe(open)
      expect(emitted(wrapper)).toEqual([])
    },
  )

  it('takes defaultOpen for the first state only', async () => {
    const wrapper = mountReasoning({ status: 'complete', defaultOpen: true })
    expect(expanded(wrapper)).toBe('true')
    await setStatus(wrapper, 'streaming')
    await setStatus(wrapper, 'complete')
    expect(expanded(wrapper)).toBe('false')
  })

  it('can start closed while streaming and still follow a later run', async () => {
    const wrapper = mountReasoning({ status: 'streaming', defaultOpen: false })
    expect(expanded(wrapper)).toBe('false')
    await setStatus(wrapper, 'complete')
    await setStatus(wrapper, 'streaming')
    expect(expanded(wrapper)).toBe('true')
  })
})

describe('GhostReasoning automatic state (R2, R3)', () => {
  it('closes on completion and opens when it starts again', async () => {
    const wrapper = mountReasoning({ status: 'streaming' })
    await setStatus(wrapper, 'complete')
    expect(expanded(wrapper)).toBe('false')
    await setStatus(wrapper, 'streaming')
    expect(expanded(wrapper)).toBe('true')
    expect(emitted(wrapper)).toEqual([false, true])
  })

  it('stays open on completion without collapseOnComplete', async () => {
    const wrapper = mountReasoning({
      status: 'streaming',
      collapseOnComplete: false,
    })
    await setStatus(wrapper, 'complete')
    expect(expanded(wrapper)).toBe('true')
    expect(emitted(wrapper)).toEqual([])
  })

  it('asks a parent that binds open, and follows the answer', async () => {
    const wrapper = mountReasoning({ status: 'streaming', open: true })
    await setStatus(wrapper, 'complete')
    expect(emitted(wrapper)).toEqual([false])
    expect(expanded(wrapper)).toBe('true')

    const accepting = mountReasoning({
      status: 'streaming',
      open: true,
      'onUpdate:open': (open: boolean) => accepting.setProps({ open }),
    })
    await setStatus(accepting, 'complete')
    await nextTick()
    expect(expanded(accepting)).toBe('false')
    // An accepted request is not a choice, so the next run opens it.
    await setStatus(accepting, 'streaming')
    await nextTick()
    expect(expanded(accepting)).toBe('true')
  })
})

describe('GhostReasoning reader choice (R4)', () => {
  it('keeps it closed for later runs after the reader closed it', async () => {
    const wrapper = mountReasoning({ status: 'streaming' })
    await wrapper.get('button').trigger('click')
    await setStatus(wrapper, 'complete')
    await setStatus(wrapper, 'streaming')
    expect(expanded(wrapper)).toBe('false')
    expect(emitted(wrapper)).toEqual([false])
  })

  it('keeps it open on completion after the reader toggled it twice', async () => {
    const wrapper = mountReasoning({ status: 'streaming' })
    await wrapper.get('button').trigger('click')
    await wrapper.get('button').trigger('click')
    await setStatus(wrapper, 'complete')
    expect(expanded(wrapper)).toBe('true')
  })

  it('keeps a choice made between runs', async () => {
    const wrapper = mountReasoning({ status: 'complete' })
    await wrapper.get('button').trigger('click')
    await setStatus(wrapper, 'streaming')
    await setStatus(wrapper, 'complete')
    expect(expanded(wrapper)).toBe('true')
  })

  it('counts a value the parent set as a choice, also with a status change', async () => {
    const wrapper = mountReasoning({ status: 'streaming', open: false })
    await wrapper.setProps({ status: 'complete', open: true })
    expect(expanded(wrapper)).toBe('true')
    expect(emitted(wrapper)).toEqual([])
  })
})

describe('GhostReasoning focus (R5)', () => {
  it('stays open when focus is in the content on completion, and after it leaves', async () => {
    const wrapper = mount(GhostReasoning, {
      attachTo: document.body,
      props: { status: 'streaming' },
      slots: { default: () => h('a', { href: '#source' }, 'Source') },
    })
    const link = wrapper.get('a').element
    link.focus()
    await wrapper.setProps({ status: 'complete' })
    expect(document.activeElement).toBe(link)
    expect(wrapper.get('button').attributes('aria-expanded')).toBe('true')
    link.blur()
    await nextTick()
    expect(wrapper.get('button').attributes('aria-expanded')).toBe('true')
  })

  it('moves focus from the content to the button when the app closes it', async () => {
    const wrapper = mount(GhostReasoning, {
      attachTo: document.body,
      props: { status: 'complete', open: true },
      slots: { default: () => h('a', { href: '#source' }, 'Source') },
    })
    wrapper.get('a').element.focus()
    await wrapper.setProps({ open: false })
    expect(document.activeElement).toBe(wrapper.get('button').element)
  })
})

describe('GhostReasoning content (R6, R7)', () => {
  function mountSteps() {
    const steps = ref<string[]>([])
    const status = ref<GhostReasoningStatus>('streaming')
    const wrapper = mount(
      defineComponent({
        components: { GhostReasoning },
        setup: () => ({ status, steps }),
        template: `<GhostReasoning :status="status">
          <!-- summaries -->
          <ul v-if="steps.length"><li v-for="s in steps" :key="s">{{ s }}</li></ul>
        </GhostReasoning>`,
      }),
      { attachTo: document.body },
    )
    return { status, steps, wrapper }
  }

  it('shows the label as text until there is content, then keeps the button', async () => {
    const { steps, wrapper } = mountSteps()
    const root = wrapper.get('[data-part="root"]')
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('[data-part="content"]').exists()).toBe(false)
    expect(wrapper.get('[data-part="label"]').text()).toBe(
      'Reasoning in progress',
    )
    expect(root.attributes('data-state')).toBeUndefined()

    steps.value = ['One']
    await nextTick()
    const button = wrapper.get('button').element
    expect(wrapper.find('[data-part="label"]').exists()).toBe(false)
    expect(root.attributes('data-state')).toBe('open')
    button.focus()

    steps.value = []
    await nextTick()
    expect(wrapper.get('button').element).toBe(button)
    expect(document.activeElement).toBe(button)
  })

  it('never opens for new content', async () => {
    const { steps, wrapper } = mountSteps()
    steps.value = ['One']
    await nextTick()
    await wrapper.get('button').trigger('click')
    steps.value = ['One', 'Two']
    await nextTick()
    expect(wrapper.get('button').attributes('aria-expanded')).toBe('false')
    expect(wrapper.findAll('li')).toHaveLength(2)
  })

  it('renders only the label without a default slot', () => {
    const wrapper = mount(GhostReasoning)
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.text()).toBe('Reasoning')
  })
})

describe('GhostReasoning markup', () => {
  it('relates the button and the content, and keeps the button across statuses', async () => {
    const wrapper = mountReasoning({ status: 'streaming' })
    const button = wrapper.get('button')
    const content = wrapper.get('[data-part="content"]')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('aria-controls')).toBe(content.attributes('id'))
    expect(content.attributes('hidden')).toBeUndefined()
    expect(button.text()).toBe('Reasoning in progress')

    const element = button.element
    await setStatus(wrapper, 'complete')
    expect(wrapper.get('button').element).toBe(element)
    expect(button.text()).toBe('Reasoning')
    expect(content.attributes('hidden')).toBeDefined()
    expect(wrapper.attributes('data-status')).toBe('complete')
    expect(wrapper.attributes('data-state')).toBe('closed')
  })

  it('has no live region and no aria-busy (R8)', () => {
    const wrapper = mountReasoning({ status: 'streaming' })
    expect(
      wrapper
        .find('[aria-live], [role="status"], [role="alert"], [aria-busy]')
        .exists(),
    ).toBe(false)
    expect(wrapper.attributes('aria-busy')).toBeUndefined()
  })

  it('merges messages over the defaults and follows a reactive object', async () => {
    const messages = reactive<{ complete?: string }>({ complete: 'Steps' })
    const wrapper = mountReasoning({ messages })
    expect(wrapper.get('button').text()).toBe('Steps')
    messages.complete = 'What I did'
    await nextTick()
    expect(wrapper.get('button').text()).toBe('What I did')
    await setStatus(wrapper, 'streaming')
    expect(wrapper.get('button').text()).toBe('Reasoning in progress')
  })

  it('passes status and open to both slots', async () => {
    const wrapper = mount(GhostReasoning, {
      props: { status: 'streaming' },
      slots: {
        label: ({ status, open }: { status: string; open: boolean }) =>
          `label ${status} ${String(open)}`,
        default: ({ status, open }: { status: string; open: boolean }) =>
          `content ${status} ${String(open)}`,
      },
    })
    expect(wrapper.get('button').text()).toBe('label streaming true')
    await wrapper.setProps({ status: 'complete' })
    expect(wrapper.get('button').text()).toBe('label complete false')
    expect(wrapper.get('[data-part="content"]').text()).toBe(
      'content complete false',
    )
  })

  it('passes attributes and listeners to the root but keeps its own hooks', async () => {
    const onClick = vi.fn()
    const wrapper = mountReasoning({
      id: 'why',
      class: 'mine',
      'data-state': 'x',
      'data-status': 'x',
      'data-part': 'x',
      onClick,
    })
    expect(wrapper.attributes()).toMatchObject({
      id: 'why',
      class: 'ghost-reasoning mine',
      'data-part': 'root',
      'data-state': 'closed',
      'data-status': 'complete',
    })
    await wrapper.get('button').trigger('click')
    expect(onClick).toHaveBeenCalledOnce()
    expect(expanded(wrapper)).toBe('true')
  })

  it('exposes the root and focuses the button', async () => {
    const exposed = ref<GhostReasoningExposed | null>(null)
    const filled = ref(false)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostReasoning,
            { ref: exposed },
            { default: () => (filled.value ? 'Done' : null) },
          ),
      }),
      { attachTo: document.body },
    )
    const api = exposed.value
    expect(api?.element).toBe(wrapper.get('[data-part="root"]').element)
    // Nothing to focus without a button, and no error either.
    api?.focus()
    expect(document.activeElement).toBe(document.body)

    filled.value = true
    await nextTick()
    api?.focus()
    expect(document.activeElement).toBe(wrapper.get('button').element)
    api?.blur()
    expect(document.activeElement).toBe(document.body)
    wrapper.unmount()
    expect(api?.element).toBeNull()
  })
})

describe('useGhostReasoning', () => {
  it('gives custom markup the same policy, and toggle counts as a choice', async () => {
    const status = ref<GhostReasoningStatus>('streaming')
    const onOpenChange = vi.fn()
    let api!: ReturnType<typeof useGhostReasoning>
    mount(
      defineComponent({
        setup() {
          api = useGhostReasoning({ status, onOpenChange })
          return () => null
        },
      }),
    )
    expect(api.isOpen.value).toBe(true)
    expect(api.triggerId.value).not.toBe(api.contentId.value)
    status.value = 'complete'
    await nextTick()
    expect(api.isOpen.value).toBe(false)
    api.toggle()
    status.value = 'streaming'
    await nextTick()
    status.value = 'complete'
    await nextTick()
    expect(api.isOpen.value).toBe(true)
    expect(onOpenChange.mock.calls).toEqual([[false], [true]])
  })
})
