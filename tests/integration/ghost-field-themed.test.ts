import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref, type VNode } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
  type GhostFieldExposed,
} from '../../packages/themes/src/index'

describe('themed GhostField', () => {
  it('exposes the mounted field root through the public themed export', () => {
    const component = ref<GhostFieldExposed | null>(null)
    const host = defineComponent({
      setup: () => () =>
        h(GhostField, { ref: component, class: 'ghost-theme' }, () => [
          h(GhostFieldLabel, {}, () => 'Region'),
          h(GhostFieldControl, null, {
            default: (field: Record<string, unknown>) => h(GhostInput, field),
          }),
        ]),
    })
    const wrapper = mount(host)
    const exposed = component.value
    expect(exposed?.element).toBe(wrapper.get('[data-ghost-field]').element)
    wrapper.unmount()
    expect(exposed?.element).toBeNull()
  })

  it('renders the same field from props as from its parts', async () => {
    const texts = {
      label: 'Region',
      description: 'Where your data is stored',
      error: 'Choose one',
    }
    const input = (field: Record<string, unknown>) => h(GhostInput, field)

    /** Generated IDs differ between two fields; everything else must not. */
    async function markupOf(render: () => VNode): Promise<string> {
      const wrapper = mount({ render })
      await flushPromises()
      const root = (wrapper.element as Element).cloneNode(true) as Element
      wrapper.unmount()
      const comments = document.createNodeIterator(
        root,
        NodeFilter.SHOW_COMMENT,
      )
      while (comments.nextNode()) (comments.referenceNode as Comment).remove()
      return root.outerHTML.replace(/(ghost-field-[a-z]+)-[\w-]+/g, '$1')
    }

    const short = await markupOf(() =>
      h(
        GhostField,
        { required: true, ...texts },
        {
          default: ({ control }: { control: Record<string, unknown> }) =>
            input({ ...control }),
        },
      ),
    )
    const parts = await markupOf(() =>
      h(GhostField, { required: true, invalid: true }, () => [
        h(GhostFieldLabel, null, () => texts.label),
        h(GhostFieldDescription, null, () => texts.description),
        h(GhostFieldControl, null, { default: input }),
        h(GhostFieldError, null, () => texts.error),
      ]),
    )
    expect(short).toBe(parts)
    expect(short).toContain('aria-invalid="true"')
    expect(short).toContain('role="alert">Choose one<')
  })
})
