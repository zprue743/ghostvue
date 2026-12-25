import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostAccordion from './GhostAccordion.vue'
import GhostAccordionContent from './GhostAccordionContent.vue'
import GhostAccordionItem from './GhostAccordionItem.vue'
import GhostAccordionTrigger from './GhostAccordionTrigger.vue'
import GhostCollapsible from './GhostCollapsible.vue'
import GhostCollapsibleContent from './GhostCollapsibleContent.vue'
import GhostCollapsibleTrigger from './GhostCollapsibleTrigger.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogDescription from './GhostDialogDescription.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import GhostDialogTrigger from './GhostDialogTrigger.vue'
import GhostDrawer from './GhostDrawer.vue'
import GhostDrawerContent from './GhostDrawerContent.vue'
import GhostDrawerDescription from './GhostDrawerDescription.vue'
import GhostDrawerTitle from './GhostDrawerTitle.vue'
import GhostDrawerTrigger from './GhostDrawerTrigger.vue'
import GhostHoverCard from './GhostHoverCard.vue'
import GhostHoverCardContent from './GhostHoverCardContent.vue'
import GhostHoverCardTrigger from './GhostHoverCardTrigger.vue'
import GhostPopover from './GhostPopover.vue'
import GhostPopoverContent from './GhostPopoverContent.vue'
import GhostPopoverTrigger from './GhostPopoverTrigger.vue'

// Templates rather than `h()`: compiled `v-if` blocks patch in document order,
// so a replacement placed first is set up before the old part starts to unmount.

type Step = 'old' | 'new' | 'none'

const attached: ReturnType<typeof mount>[] = []

/** Mounts `template`, which reads `step`, with the old part on screen. */
async function mountParts(template: string) {
  const step = ref<Step>('old')
  const wrapper = mount(
    defineComponent({
      components: {
        GhostAccordion,
        GhostAccordionContent,
        GhostAccordionItem,
        GhostAccordionTrigger,
        GhostCollapsible,
        GhostCollapsibleContent,
        GhostCollapsibleTrigger,
        GhostDialog,
        GhostDialogContent,
        GhostDialogDescription,
        GhostDialogTitle,
        GhostDialogTrigger,
        GhostDrawer,
        GhostDrawerContent,
        GhostDrawerDescription,
        GhostDrawerTitle,
        GhostDrawerTrigger,
        GhostHoverCard,
        GhostHoverCardContent,
        GhostHoverCardTrigger,
        GhostPopover,
        GhostPopoverContent,
        GhostPopoverTrigger,
      },
      setup: () => ({ step }),
      template,
    }),
    { attachTo: document.body },
  )
  attached.push(wrapper)
  await flushPromises()
  return async (next: Step) => {
    step.value = next
    await flushPromises()
  }
}

function getPart(part: string): HTMLElement {
  const element = document.querySelector(`[data-part="${part}"]`)
  if (!(element instanceof HTMLElement)) {
    throw new Error(`Expected a part named ${part}`)
  }
  return element
}

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
})

interface PartCase {
  tag: string
  part: string
  attribute: 'aria-labelledby' | 'aria-describedby'
  /** Puts the parts under test in an open root with its content part. */
  wrap: (parts: string) => string
}

const inDialog = (parts: string) =>
  `<GhostDialog default-open><GhostDialogContent>${parts}</GhostDialogContent></GhostDialog>`
const inDrawer = (parts: string) =>
  `<GhostDrawer default-open><GhostDrawerContent>${parts}</GhostDrawerContent></GhostDrawer>`

const cases: PartCase[] = [
  {
    tag: 'GhostPopoverTrigger',
    part: 'trigger',
    attribute: 'aria-labelledby',
    wrap: (parts) =>
      `<GhostPopover default-open>${parts}<GhostPopoverContent>Body</GhostPopoverContent></GhostPopover>`,
  },
  {
    tag: 'GhostHoverCardTrigger',
    part: 'trigger',
    attribute: 'aria-labelledby',
    wrap: (parts) =>
      `<GhostHoverCard default-open>${parts}<GhostHoverCardContent>Body</GhostHoverCardContent></GhostHoverCard>`,
  },
  {
    tag: 'GhostDialogTitle',
    part: 'title',
    attribute: 'aria-labelledby',
    wrap: inDialog,
  },
  {
    tag: 'GhostDialogDescription',
    part: 'description',
    attribute: 'aria-describedby',
    wrap: (parts) =>
      inDialog(`<GhostDialogTitle>Title</GhostDialogTitle>${parts}`),
  },
  {
    tag: 'GhostDrawerTitle',
    part: 'title',
    attribute: 'aria-labelledby',
    wrap: inDrawer,
  },
  {
    tag: 'GhostDrawerDescription',
    part: 'description',
    attribute: 'aria-describedby',
    wrap: (parts) =>
      inDrawer(`<GhostDrawerTitle>Title</GhostDrawerTitle>${parts}`),
  },
  {
    tag: 'GhostCollapsibleTrigger',
    part: 'trigger',
    attribute: 'aria-labelledby',
    wrap: (parts) =>
      `<GhostCollapsible default-open>${parts}<GhostCollapsibleContent>Body</GhostCollapsibleContent></GhostCollapsible>`,
  },
  {
    tag: 'GhostAccordionTrigger',
    part: 'trigger',
    attribute: 'aria-labelledby',
    wrap: (parts) =>
      `<GhostAccordion type="single" default-value="one"><GhostAccordionItem value="one">${parts}<GhostAccordionContent>Body</GhostAccordionContent></GhostAccordionItem></GhostAccordion>`,
  },
]

describe.each(cases)('$tag replaced while open', (testCase) => {
  const { tag, part, attribute, wrap } = testCase

  function expectNamedByPart(): void {
    const id = getPart(part).id
    expect(id).toBeTruthy()
    expect(getPart('content').getAttribute(attribute)).toBe(id)
  }

  it('keeps the panel linked when its key changes', async () => {
    const show = await mountParts(
      wrap(`<${tag} v-if="step !== 'none'" :key="step">Text</${tag}>`),
    )
    expectNamedByPart()
    await show('new')
    expectNamedByPart()
  })

  it('keeps the panel linked when the replacement comes first', async () => {
    const show = await mountParts(
      wrap(
        `<${tag} v-if="step === 'new'" id="new-part">New</${tag}>` +
          `<${tag} v-if="step === 'old'">Old</${tag}>`,
      ),
    )
    expectNamedByPart()
    await show('new')
    expect(getPart(part).id).toBe('new-part')
    expectNamedByPart()
    await show('old')
    expectNamedByPart()
  })

  it('still unlinks the panel when the part is removed', async () => {
    const show = await mountParts(
      wrap(`<${tag} v-if="step !== 'none'" :key="step">Text</${tag}>`),
    )
    await show('new')
    await show('none')
    expect(getPart('content').hasAttribute(attribute)).toBe(false)
  })
})

describe.each([
  { root: 'GhostPopover', attributes: '' },
  { root: 'GhostHoverCard', attributes: ':open-delay="0"' },
  { root: 'GhostDialog', attributes: '' },
  { root: 'GhostDialog', attributes: ':modal="false"' },
  { root: 'GhostDrawer', attributes: '' },
])('$root $attributes closed after its trigger was replaced', (testCase) => {
  const { root, attributes } = testCase
  const title = /Dialog|Drawer/.test(root)
    ? `<${root}Title>Title</${root}Title>`
    : ''
  const content = `<${root}Content>${title}<button id="inside">In</button></${root}Content>`

  /** Opens from the old trigger, replaces it, and presses Escape inside. */
  async function closeAfterReplacing(trigger: string): Promise<void> {
    const show = await mountParts(
      `<${root} ${attributes}>${trigger}${content}</${root}>`,
    )
    const first = getPart('trigger')
    first.focus()
    if (root === 'GhostHoverCard') {
      await vi.waitFor(() => getPart('content'))
    } else {
      first.click()
    }
    await flushPromises()
    getPart('content').querySelector('button')?.focus()
    expect(document.activeElement?.id).toBe('inside')

    await show('new')
    expect(getPart('trigger')).not.toBe(first)
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    )
    await flushPromises()
    expect(getPart('trigger').getAttribute('aria-expanded')).toBe('false')
  }

  it('returns focus to the new trigger when its key changed', async () => {
    await closeAfterReplacing(
      `<${root}Trigger :key="step">Open</${root}Trigger>`,
    )
    expect(document.activeElement).toBe(getPart('trigger'))
  })

  it('returns focus to a new trigger placed before the old one', async () => {
    await closeAfterReplacing(
      `<${root}Trigger v-if="step === 'new'">New</${root}Trigger>` +
        `<${root}Trigger v-if="step === 'old'">Old</${root}Trigger>`,
    )
    expect(document.activeElement).toBe(getPart('trigger'))
  })
})
