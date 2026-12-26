import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, type Component } from 'vue'

import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostComboboxTrigger,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
  GhostToggleGroup,
  GhostToggleGroupItem,
} from '../../packages/themes/src/index'

/*
 * The themed controls that take `size` follow GhostButton and GhostInput:
 * `sm` and `lg` render `data-size`, `md` and an omitted size render none, and
 * the wrapper consumes `size` so it never reaches the DOM as an attribute.
 */
interface SizedControl {
  name: string
  /** Renders the control with the given size props. */
  render: (sizeProps: Record<string, unknown>) => ReturnType<typeof h>
  /** Selector for the element that carries `data-size`. */
  hook: string
  /** Selector for parts that must never carry their own `data-size`. */
  parts: string
}

const controls: SizedControl[] = [
  {
    name: 'GhostSegmentedControl',
    render: (sizeProps) =>
      h(
        GhostSegmentedControl,
        { defaultValue: 'day', 'aria-label': 'Range', ...sizeProps },
        () => [
          h(GhostSegmentedControlItem, { value: 'day' }, () => 'Day'),
          h(GhostSegmentedControlItem, { value: 'week' }, () => 'Week'),
        ],
      ),
    hook: '.ghost-segmented-control',
    parts: '.ghost-segmented-control-item',
  },
  {
    name: 'GhostToggleGroup',
    render: (sizeProps) =>
      h(
        GhostToggleGroup,
        { defaultValue: 'bold', 'aria-label': 'Format', ...sizeProps },
        () => [
          h(GhostToggleGroupItem, { value: 'bold' }, () => 'Bold'),
          h(GhostToggleGroupItem, { value: 'italic' }, () => 'Italic'),
        ],
      ),
    hook: '.ghost-toggle-group',
    parts: '.ghost-toggle-group-item',
  },
  {
    name: 'GhostTabsList',
    render: (sizeProps) =>
      h(
        GhostTabs,
        { defaultValue: 'all' },
        {
          default: () => [
            h(GhostTabsList, { 'aria-label': 'Filter', ...sizeProps }, () => [
              h(GhostTabsTrigger, { value: 'all' }, () => 'All'),
              h(GhostTabsTrigger, { value: 'open' }, () => 'Open'),
            ]),
            h(GhostTabsContent, { value: 'all' }, () => 'All invoices'),
          ],
        },
      ),
    hook: '.ghost-tabs-list',
    parts: '.ghost-tabs-trigger, .ghost-tabs-content',
  },
  {
    name: 'GhostSelectTrigger',
    render: (sizeProps) =>
      h(
        GhostSelect,
        { defaultValue: 'open' },
        {
          default: () => [
            h(
              GhostSelectTrigger,
              { 'aria-label': 'Status', ...sizeProps },
              () => h(GhostSelectValue),
            ),
            h(GhostSelectContent, { portal: false }, () => [
              h(GhostSelectOption, { value: 'open' }, () => 'Open'),
            ]),
          ],
        },
      ),
    hook: '.ghost-select-trigger',
    parts: '.ghost-select-content, [role="option"]',
  },
  {
    name: 'GhostComboboxInput',
    render: (sizeProps) => renderCombobox(sizeProps, {}),
    hook: '.ghost-combobox-input',
    parts: '.ghost-combobox-trigger, .ghost-combobox-content, [role="option"]',
  },
  {
    name: 'GhostComboboxTrigger',
    render: (sizeProps) => renderCombobox({}, sizeProps),
    hook: '.ghost-combobox-trigger',
    parts: '.ghost-combobox-input, .ghost-combobox-content, [role="option"]',
  },
]

/** The input and the trigger are siblings, so each takes its own size. */
function renderCombobox(
  inputProps: Record<string, unknown>,
  triggerProps: Record<string, unknown>,
) {
  return h(GhostCombobox, null, {
    default: () => [
      h(GhostComboboxInput, { 'aria-label': 'Owner', ...inputProps }),
      h(
        GhostComboboxTrigger,
        { 'aria-label': 'Show owners', ...triggerProps },
        () => 'v',
      ),
      h(GhostComboboxContent, { portal: false }, () => [
        h(GhostComboboxOption, { value: 'ada' }, () => 'Ada'),
      ]),
    ],
  })
}

function mountControl(control: SizedControl, sizeProps: object) {
  return mount(
    defineComponent({
      setup: () => () => control.render({ ...sizeProps }),
    }),
  )
}

describe('themed control size', () => {
  for (const control of controls) {
    describe(control.name, () => {
      it('renders no data-size when size is omitted or md', () => {
        for (const sizeProps of [{}, { size: 'md' }]) {
          const wrapper = mountControl(control, sizeProps)
          const root = wrapper.get(control.hook)
          expect(root.attributes('data-size')).toBeUndefined()
          expect(root.attributes('size')).toBeUndefined()
          expect(root.attributes('data-themed')).toBe('')
          wrapper.unmount()
        }
      })

      it.each(['sm', 'lg'] as const)(
        'renders data-size="%s" on the styling hook only',
        (size) => {
          const wrapper = mountControl(control, { size })
          const root = wrapper.get(control.hook)
          expect(root.attributes('data-size')).toBe(size)
          expect(root.attributes('size')).toBeUndefined()
          // Every part in one control shares the root size.
          for (const part of wrapper.findAll(control.parts)) {
            expect(part.attributes('data-size')).toBeUndefined()
          }
          wrapper.unmount()
        },
      )
    })
  }

  it('does not forward size to a component `as` select trigger host', () => {
    const received: unknown[] = []
    const Host: Component = defineComponent({
      inheritAttrs: false,
      props: { size: { type: String, default: undefined } },
      setup(props, { attrs, slots }) {
        return () => {
          received.push(props.size)
          return h('button', { ...attrs, type: 'button' }, slots['default']?.())
        }
      },
    })
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostSelect,
            { defaultValue: 'open' },
            {
              default: () => [
                h(
                  GhostSelectTrigger,
                  { as: Host, size: 'sm', 'aria-label': 'Status' },
                  () => h(GhostSelectValue),
                ),
                h(GhostSelectContent, { portal: false }, () => [
                  h(GhostSelectOption, { value: 'open' }, () => 'Open'),
                ]),
              ],
            },
          ),
      }),
    )
    const trigger = wrapper.get('.ghost-select-trigger')
    expect(trigger.attributes('data-size')).toBe('sm')
    expect(received.length).toBeGreaterThan(0)
    expect(received.every((value) => value === undefined)).toBe(true)
    wrapper.unmount()
  })
})
