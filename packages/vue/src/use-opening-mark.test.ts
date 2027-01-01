import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type PropType,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostCollapsible from './GhostCollapsible.vue'
import GhostCollapsibleContent from './GhostCollapsibleContent.vue'
import GhostTree from './GhostTree.vue'
import GhostTreeGroup from './GhostTreeGroup.vue'
import GhostTreeItem from './GhostTreeItem.vue'

const open = ref(false)
/** Renders the panel only while it is open, like `v-if` in an app. */
const onlyWhenOpen = ref(false)

const Collapsible = defineComponent(
  () => () =>
    h(GhostCollapsible, { open: open.value }, () =>
      onlyWhenOpen.value && !open.value
        ? undefined
        : h(GhostCollapsibleContent, { class: 'panel' }, () => 'Text'),
    ),
)

const Tree = defineComponent(
  () => () =>
    h(
      GhostTree,
      { 'aria-label': 'Files', expanded: open.value ? ['a'] : [] },
      () =>
        h(GhostTreeItem, { value: 'a' }, () =>
          h(GhostTreeGroup, { class: 'panel' }, () =>
            h(GhostTreeItem, { value: 'b' }, () => 'Text'),
          ),
        ),
    ),
)

describe.each([
  ['collapsible', Collapsible],
  ['tree group', Tree],
])('the private opening marker of a %s', (_, Component) => {
  let frames: FrameRequestCallback[]

  function paint(): Promise<void> {
    for (const frame of frames.splice(0)) frame(0)
    return nextTick()
  }

  beforeEach(() => {
    open.value = false
    onlyWhenOpen.value = false
    frames = []
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) =>
      frames.push(frame),
    )
    vi.stubGlobal('cancelAnimationFrame', () => {
      frames = []
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const marked = (wrapper: ReturnType<typeof mount>) =>
    wrapper.get('.panel').attributes('data-ghost-opening') !== undefined

  it('is there for the first paint of an opened panel, then goes', async () => {
    const wrapper = mount(Component)
    expect(marked(wrapper)).toBe(false)

    open.value = true
    await nextTick()
    await nextTick()
    expect(wrapper.get('.panel').attributes('hidden')).toBeUndefined()
    expect(marked(wrapper)).toBe(true)
    await paint()
    expect(marked(wrapper)).toBe(true)
    await paint()
    expect(marked(wrapper)).toBe(false)
    wrapper.unmount()
  })

  it('goes at once when the panel closes again', async () => {
    const wrapper = mount(Component)
    open.value = true
    await nextTick()
    open.value = false
    await nextTick()
    expect(marked(wrapper)).toBe(false)
    expect(frames).toEqual([])
    wrapper.unmount()
  })

  it('is not there for a panel that starts open', async () => {
    open.value = true
    const wrapper = mount(Component)
    expect(marked(wrapper)).toBe(false)
    await nextTick()
    expect(marked(wrapper)).toBe(false)
    wrapper.unmount()
  })

  it('is not in the HTML of the server', async () => {
    open.value = true
    expect(await renderToString(createSSRApp(Component))).not.toContain(
      'data-ghost-opening',
    )
  })

  it('leaves no frame behind when it unmounts', async () => {
    const wrapper = mount(Component)
    open.value = true
    await nextTick()
    wrapper.unmount()
    expect(frames).toEqual([])
  })
})

describe('the private opening marker of a panel that is created when it opens', () => {
  it('is there from its first render', async () => {
    onlyWhenOpen.value = true
    open.value = false
    const wrapper = mount(Collapsible)
    expect(wrapper.find('.panel').exists()).toBe(false)
    open.value = true
    await nextTick()
    expect(wrapper.get('.panel').attributes()).toHaveProperty(
      'data-ghost-opening',
    )
    wrapper.unmount()
  })
})

it('asks no frame of a server when a panel opens during its render', async () => {
  const Opener = defineComponent({
    props: {
      toggle: { type: Function as PropType<() => void>, required: true },
    },
    setup(props) {
      props.toggle()
      return () => 'Opened'
    },
  })
  vi.stubGlobal('requestAnimationFrame', undefined)
  try {
    await expect(
      renderToString(
        createSSRApp(() =>
          h(GhostCollapsible, null, {
            default: ({ toggle }: { toggle: () => void }) =>
              h(Opener, { toggle }),
          }),
        ),
      ),
    ).resolves.toContain('Opened')
  } finally {
    vi.unstubAllGlobals()
  }
})
