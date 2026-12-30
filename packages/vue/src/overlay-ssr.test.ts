/** @vitest-environment node */

import { createSSRApp, defineComponent, h, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'

import GhostDialog from './GhostDialog.vue'
import GhostDialogClose from './GhostDialogClose.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogDescription from './GhostDialogDescription.vue'
import GhostDialogOverlay from './GhostDialogOverlay.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import GhostDialogTrigger from './GhostDialogTrigger.vue'
import GhostDrawer from './GhostDrawer.vue'
import GhostDrawerClose from './GhostDrawerClose.vue'
import GhostDrawerContent from './GhostDrawerContent.vue'
import GhostDrawerOverlay from './GhostDrawerOverlay.vue'
import GhostDrawerTitle from './GhostDrawerTitle.vue'
import GhostDrawerTrigger from './GhostDrawerTrigger.vue'
import GhostCollapsible from './GhostCollapsible.vue'
import GhostCollapsibleContent from './GhostCollapsibleContent.vue'
import GhostCollapsibleTrigger from './GhostCollapsibleTrigger.vue'
import GhostPopover from './GhostPopover.vue'
import GhostPopoverClose from './GhostPopoverClose.vue'
import GhostPopoverContent from './GhostPopoverContent.vue'
import GhostPopoverTrigger from './GhostPopoverTrigger.vue'
import GhostDropdownMenu from './GhostDropdownMenu.vue'
import GhostDropdownMenuContent from './GhostDropdownMenuContent.vue'
import GhostDropdownMenuItem from './GhostDropdownMenuItem.vue'
import GhostDropdownMenuTrigger from './GhostDropdownMenuTrigger.vue'
import GhostMenubar from './GhostMenubar.vue'
import GhostMenubarContent from './GhostMenubarContent.vue'
import GhostMenubarItem from './GhostMenubarItem.vue'
import GhostMenubarMenu from './GhostMenubarMenu.vue'
import GhostMenubarTrigger from './GhostMenubarTrigger.vue'
import GhostHoverCard from './GhostHoverCard.vue'
import GhostHoverCardContent from './GhostHoverCardContent.vue'
import GhostHoverCardTrigger from './GhostHoverCardTrigger.vue'
import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'
import GhostTooltip from './GhostTooltip.vue'
import GhostTooltipContent from './GhostTooltipContent.vue'
import GhostTooltipTrigger from './GhostTooltipTrigger.vue'
import GhostPortal from './GhostPortal.vue'
import { useDismissableLayer } from './use-dismissable-layer'
import { useFloating } from './use-floating'
import { useInertOthers } from './use-inert-others'
import { useScrollLock } from './use-scroll-lock'

/** Vue 3.6 writes `<!--[!-->` where a slot shows its fallback content. */
function withoutFragmentMarkers(html: string): string {
  return ['<!--[-->', '<!--[!-->', '<!--]-->'].reduce(
    (rest, marker) => rest.replaceAll(marker, ''),
    html,
  )
}

describe('overlay primitives in Node SSR (no window or document)', () => {
  it('renders all overlay and modal primitives without window or document globals', async () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')

    const Comp = defineComponent({
      setup() {
        const anchor = ref<HTMLElement | null>(null)
        const floating = ref<HTMLElement | null>(null)

        useDismissableLayer(floating, { onDismiss: () => undefined })
        useScrollLock(true)
        useInertOthers(floating, true)
        const { x, y, placement } = useFloating(anchor, floating, {
          placement: 'right',
        })

        return () =>
          h('div', [
            h('button', { ref: anchor, type: 'button' }, 'Trigger'),
            h(
              GhostPortal,
              { to: 'body', defer: true },
              {
                default: () =>
                  h(
                    'div',
                    {
                      ref: floating,
                      'data-coords': `${String(x.value)},${String(y.value)},${placement.value}`,
                    },
                    'Overlay content',
                  ),
              },
            ),
          ])
      },
    })

    const html = await renderToString(createSSRApp(Comp))
    expect(html).toContain('Trigger')
    expect(html).toContain('Overlay content')
    expect(html).toContain('data-coords="0,0,right"')
  })

  it('renders GhostDropdownMenu closed and defaultOpen states cleanly in Node SSR', async () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')

    const ClosedApp = defineComponent({
      setup() {
        return () =>
          h(GhostDropdownMenu, null, {
            default: () => [
              h(GhostDropdownMenuTrigger, null, () => 'Closed menu'),
              h(GhostDropdownMenuContent, null, () =>
                h(GhostDropdownMenuItem, null, () => 'Hidden item'),
              ),
            ],
          })
      },
    })

    const closedHtml = await renderToString(createSSRApp(ClosedApp))
    expect(closedHtml).toContain('Closed menu')
    expect(closedHtml).toContain('aria-expanded="false"')
    expect(closedHtml).toContain('aria-haspopup="menu"')
    expect(closedHtml).not.toContain('Hidden item')

    const OpenApp = defineComponent({
      setup() {
        return () =>
          h(
            GhostDropdownMenu,
            { defaultOpen: true },
            {
              default: () => [
                h(GhostDropdownMenuTrigger, null, () => 'Open menu'),
                h(GhostDropdownMenuContent, null, () =>
                  h(GhostDropdownMenuItem, null, () => 'Visible item'),
                ),
              ],
            },
          )
      },
    })

    const openHtml = await renderToString(createSSRApp(OpenApp))
    expect(openHtml).toContain('Open menu')
    expect(openHtml).toContain('aria-expanded="true"')
    expect(openHtml).toContain('Visible item')
    expect(openHtml).toContain('role="menu"')
    expect(openHtml).toContain('visibility:hidden')
  })

  it('renders GhostMenubar closed menus cleanly in Node SSR', async () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')

    const ClosedApp = defineComponent({
      setup() {
        return () =>
          h(GhostMenubar, null, {
            default: () =>
              h(GhostMenubarMenu, null, {
                default: () => [
                  h(GhostMenubarTrigger, null, () => 'File'),
                  h(GhostMenubarContent, null, () =>
                    h(GhostMenubarItem, null, () => 'Hidden item'),
                  ),
                ],
              }),
          })
      },
    })

    const closedHtml = await renderToString(createSSRApp(ClosedApp))
    expect(closedHtml).toContain('role="menubar"')
    expect(closedHtml).toContain('File')
    expect(closedHtml).toContain('aria-expanded="false"')
    expect(closedHtml).toContain('aria-haspopup="menu"')
    expect(closedHtml).toContain('role="menuitem"')
    expect(closedHtml).not.toContain('Hidden item')
  })

  it('renders GhostPopover closed and defaultOpen states cleanly in Node SSR', async () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')

    const ClosedApp = defineComponent({
      setup() {
        return () =>
          h(GhostPopover, null, {
            default: () => [
              h(GhostPopoverTrigger, null, () => 'Closed trigger'),
              h(GhostPopoverContent, null, () => 'Hidden SSR panel'),
            ],
          })
      },
    })

    const closedHtml = await renderToString(createSSRApp(ClosedApp))
    expect(closedHtml).toContain('Closed trigger')
    expect(closedHtml).toContain('aria-expanded="false"')
    expect(closedHtml).not.toContain('Hidden SSR panel')

    const OpenApp = defineComponent({
      setup() {
        return () =>
          h(
            GhostPopover,
            { defaultOpen: true },
            {
              default: () => [
                h(GhostPopoverTrigger, null, () => 'Open trigger'),
                h(GhostPopoverContent, null, () => [
                  h('p', 'Visible SSR panel'),
                  h(GhostPopoverClose, null, () => 'Dismiss'),
                ]),
              ],
            },
          )
      },
    })

    const openHtml = await renderToString(createSSRApp(OpenApp))
    expect(openHtml).toContain('Open trigger')
    expect(openHtml).toContain('aria-expanded="true"')
    expect(openHtml).toContain('Visible SSR panel')
    expect(openHtml).toContain('role="dialog"')
    expect(openHtml).toContain('visibility:hidden')
  })

  it('renders GhostSelect closed and defaultOpen states cleanly in Node SSR', async () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')

    const ClosedApp = defineComponent({
      setup() {
        return () =>
          h(
            GhostSelect,
            { name: 'fruit', defaultValue: 'a' },
            {
              default: () => [
                h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                h(GhostSelectContent, null, () =>
                  h(GhostSelectOption, { value: 'a' }, () => 'Apple'),
                ),
              ],
            },
          )
      },
    })

    const closedHtml = await renderToString(createSSRApp(ClosedApp))
    expect(closedHtml).toContain('aria-expanded="false"')
    expect(closedHtml).toContain('role="listbox"')
    expect(closedHtml).toContain('hidden')

    const OpenApp = defineComponent({
      setup() {
        return () =>
          h(
            GhostSelect,
            { defaultOpen: true, name: 'fruit' },
            {
              default: () => [
                h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                h(GhostSelectContent, null, () =>
                  h(GhostSelectOption, { value: 'a' }, () => 'Apple'),
                ),
              ],
            },
          )
      },
    })

    const openHtml = await renderToString(createSSRApp(OpenApp))
    expect(openHtml).toContain('aria-expanded="true"')
    expect(openHtml).toContain('role="listbox"')
    expect(openHtml).toContain('visibility:hidden')
    expect(withoutFragmentMarkers(closedHtml)).toMatch(
      /role="combobox"[^>]*>[^<]*<span[^>]*data-part="value"[^>]*>a<\/span>/,
    )
  })

  it('renders GhostSelect multiple closed, empty, and defaultOpen states cleanly in Node SSR', async () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')

    const ClosedApp = defineComponent({
      setup() {
        return () =>
          h(
            GhostSelect,
            { multiple: true, name: 'labels', defaultValue: ['bug', 'docs'] },
            {
              default: () => [
                h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                h(GhostSelectContent, null, () => [
                  h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                  h(GhostSelectOption, { value: 'docs' }, () => 'Docs'),
                  h(
                    GhostSelectOption,
                    { value: 'triage' },
                    () => 'Needs triage',
                  ),
                ]),
              ],
            },
          )
      },
    })

    const closedHtml = await renderToString(createSSRApp(ClosedApp))
    expect(closedHtml).toContain('aria-expanded="false"')
    expect(closedHtml).toContain('aria-multiselectable="true"')
    expect(closedHtml).toContain('aria-hidden="true"')
    expect(closedHtml).toContain('hidden')
    expect(withoutFragmentMarkers(closedHtml)).toMatch(
      /role="combobox"[^>]*>[^<]*<span[^>]*data-part="value"[^>]*>bug, docs<\/span>/,
    )
    expect(closedHtml).toContain('name="labels"')
    expect(closedHtml).toContain('value="bug"')
    expect(closedHtml).toContain('value="docs"')

    const EmptyClosedApp = defineComponent({
      setup() {
        return () =>
          h(
            GhostSelect,
            { multiple: true, name: 'labels', defaultValue: [] },
            {
              default: () => [
                h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                h(GhostSelectContent, null, () => [
                  h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                ]),
              ],
            },
          )
      },
    })

    const emptyHtml = await renderToString(createSSRApp(EmptyClosedApp))
    expect(emptyHtml).not.toContain('name="labels"')
    expect(emptyHtml).toContain('class="ghost-visually-hidden"')

    const OpenApp = defineComponent({
      setup() {
        return () =>
          h(
            GhostSelect,
            {
              multiple: true,
              defaultOpen: true,
              name: 'labels',
              defaultValue: ['bug'],
            },
            {
              default: () => [
                h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                h(GhostSelectContent, null, () => [
                  h(GhostSelectOption, { value: 'bug' }, () => 'Bug'),
                  h(GhostSelectOption, { value: 'docs' }, () => 'Docs'),
                ]),
              ],
            },
          )
      },
    })

    const openHtml = await renderToString(createSSRApp(OpenApp))
    expect(openHtml).toContain('aria-expanded="true"')
    expect(openHtml).toContain('aria-multiselectable="true"')
    expect(openHtml).toContain('visibility:hidden')
    expect(openHtml).toContain('data-value="bug"')
    expect(openHtml).toContain('aria-selected="true"')
    expect(openHtml).toContain('aria-selected="false"')
  })

  it('renders GhostTooltip closed and defaultOpen states cleanly in Node SSR', async () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')

    const ClosedApp = defineComponent({
      setup() {
        return () =>
          h(GhostTooltip, null, {
            default: () => [
              h(GhostTooltipTrigger, null, () => 'Closed trigger'),
              h(GhostTooltipContent, null, () => 'Hidden SSR hint'),
            ],
          })
      },
    })

    const closedHtml = await renderToString(createSSRApp(ClosedApp))
    expect(closedHtml).toContain('Closed trigger')
    expect(closedHtml).not.toContain('aria-describedby')
    expect(closedHtml).not.toContain('Hidden SSR hint')

    const OpenApp = defineComponent({
      setup() {
        return () =>
          h(
            GhostTooltip,
            { defaultOpen: true },
            {
              default: () => [
                h(GhostTooltipTrigger, null, () => 'Open trigger'),
                h(GhostTooltipContent, null, () => 'Visible SSR hint'),
              ],
            },
          )
      },
    })

    const openHtml = await renderToString(createSSRApp(OpenApp))
    expect(openHtml).toContain('Open trigger')
    expect(openHtml).toContain('aria-describedby')
    expect(openHtml).toContain('Visible SSR hint')
    expect(openHtml).toContain('role="tooltip"')
    expect(openHtml).toContain('visibility:hidden')
  })

  it('renders GhostHoverCard closed and defaultOpen states cleanly in Node SSR', async () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')

    const ClosedApp = defineComponent({
      setup() {
        return () =>
          h(GhostHoverCard, null, {
            default: () => [
              h(GhostHoverCardTrigger, null, () => 'Closed trigger'),
              h(GhostHoverCardContent, null, () => 'Hidden SSR card'),
            ],
          })
      },
    })

    const closedHtml = await renderToString(createSSRApp(ClosedApp))
    expect(closedHtml).toContain('Closed trigger')
    expect(closedHtml).toContain('aria-expanded="false"')
    expect(closedHtml).not.toContain('Hidden SSR card')

    const OpenApp = defineComponent({
      setup() {
        return () =>
          h(
            GhostHoverCard,
            { defaultOpen: true },
            {
              default: () => [
                h(GhostHoverCardTrigger, null, () => 'Open trigger'),
                h(GhostHoverCardContent, null, () => 'Visible SSR card'),
              ],
            },
          )
      },
    })

    const openHtml = await renderToString(createSSRApp(OpenApp))
    expect(openHtml).toContain('Open trigger')
    expect(openHtml).toContain('aria-expanded="true"')
    expect(openHtml).toContain('Visible SSR card')
    expect(openHtml).toContain('role="dialog"')
    expect(openHtml).toContain('visibility:hidden')
  })

  it('renders GhostDialog closed and defaultOpen states cleanly in Node SSR', async () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')

    const ClosedApp = defineComponent({
      setup() {
        return () =>
          h(GhostDialog, null, {
            default: () => [
              h(GhostDialogTrigger, null, () => 'Closed dialog trigger'),
              h(GhostDialogOverlay),
              h(GhostDialogContent, null, () => [
                h(GhostDialogTitle, null, () => 'Hidden SSR title'),
                h(GhostDialogDescription, null, () => 'Hidden SSR description'),
                h(GhostDialogClose, null, () => 'Dismiss'),
              ]),
            ],
          })
      },
    })

    const closedHtml = await renderToString(createSSRApp(ClosedApp))
    expect(closedHtml).toContain('Closed dialog trigger')
    expect(closedHtml).toContain('aria-expanded="false"')
    expect(closedHtml).not.toContain('Hidden SSR title')
    expect(closedHtml).not.toContain('Hidden SSR description')

    const OpenApp = defineComponent({
      setup() {
        return () =>
          h(
            GhostDialog,
            { defaultOpen: true },
            {
              default: () => [
                h(GhostDialogTrigger, null, () => 'Open dialog trigger'),
                h(GhostDialogOverlay, { portal: false }),
                h(GhostDialogContent, { portal: false }, () => [
                  h(GhostDialogTitle, null, () => 'Visible SSR title'),
                  h(
                    GhostDialogDescription,
                    null,
                    () => 'Visible SSR description',
                  ),
                  h(GhostDialogClose, null, () => 'Close'),
                ]),
              ],
            },
          )
      },
    })

    const openHtml = await renderToString(createSSRApp(OpenApp))
    expect(openHtml).toContain('Open dialog trigger')
    expect(openHtml).toContain('aria-expanded="true"')
    expect(openHtml).toContain('Visible SSR title')
    expect(openHtml).toContain('Visible SSR description')
    expect(openHtml).toContain('role="dialog"')
    expect(openHtml).toContain('aria-modal="true"')
    expect(openHtml).toContain('data-part="overlay"')
  })

  it('renders GhostDrawer closed and defaultOpen states cleanly in Node SSR', async () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')

    const render = (open: boolean) =>
      renderToString(
        createSSRApp(
          defineComponent({
            setup() {
              return () =>
                h(
                  GhostDrawer,
                  { defaultOpen: open, side: 'bottom' },
                  {
                    default: () => [
                      h(GhostDrawerTrigger, null, () => 'Drawer trigger'),
                      h(GhostDrawerOverlay, { portal: false }),
                      h(GhostDrawerContent, { portal: false }, () => [
                        h(GhostDrawerTitle, null, () => 'SSR drawer title'),
                        h(GhostDrawerClose, null, () => 'Close'),
                      ]),
                    ],
                  },
                )
            },
          }),
        ),
      )

    const closedHtml = await render(false)
    expect(closedHtml).toContain('aria-expanded="false"')
    expect(closedHtml).toContain('data-side="bottom"')
    expect(closedHtml).not.toContain('SSR drawer title')

    const openHtml = await render(true)
    expect(openHtml).toContain('aria-expanded="true"')
    expect(openHtml).toContain('SSR drawer title')
    expect(openHtml).toContain('role="dialog"')
    expect(openHtml).toContain('data-side="bottom"')
    // Without document access the server falls back to LTR.
    expect(openHtml).toContain('data-dir="ltr"')
    expect(openHtml).toContain('data-part="overlay"')
  })

  it('renders GhostCollapsible closed and defaultOpen states cleanly in Node SSR', async () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')

    const ClosedApp = defineComponent({
      setup() {
        return () =>
          h(GhostCollapsible, null, {
            default: () => [
              h(GhostCollapsibleTrigger, null, () => 'Closed disclosure'),
              h(GhostCollapsibleContent, null, () => 'Hidden SSR disclosure'),
            ],
          })
      },
    })

    const closedHtml = await renderToString(createSSRApp(ClosedApp))
    expect(closedHtml).toContain('Closed disclosure')
    expect(closedHtml).toContain('aria-expanded="false"')
    expect(closedHtml).toContain('Hidden SSR disclosure')
    expect(closedHtml).toContain('hidden')

    const OpenApp = defineComponent({
      setup() {
        return () =>
          h(
            GhostCollapsible,
            { defaultOpen: true },
            {
              default: () => [
                h(GhostCollapsibleTrigger, null, () => 'Open disclosure'),
                h(
                  GhostCollapsibleContent,
                  null,
                  () => 'Visible SSR disclosure',
                ),
              ],
            },
          )
      },
    })

    const openHtml = await renderToString(createSSRApp(OpenApp))
    expect(openHtml).toContain('Open disclosure')
    expect(openHtml).toContain('aria-expanded="true"')
    expect(openHtml).toContain('Visible SSR disclosure')
    expect(openHtml).not.toContain(' hidden')
  })
})
