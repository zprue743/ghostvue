<script setup lang="ts">
import { GhostSubmenu } from '@ghostvue/themes'

import MenuMarksItems from './MenuMarksItems.vue'
import { menuMarksParts } from './menu-marks-parts'

/*
 * Browser fixture for the default marks and the danger tone of themed menus
 * (tests/e2e/menu-marks.spec.ts; dropdown menu spec, "Additions for 0.9.0").
 * The menu and its submenu hold the same items. The query picks the case:
 *
 * - `kind`: `dropdown` (default), `context` or `menubar`.
 * - `headless`, `headless-sub`: present to build that menu from `@ghostvue/vue`.
 * - `rtl`: present to lay the page out right to left.
 * - `surface-dir`: `dir` of the menu surface alone.
 * - `mode`: `light` (default) or `dark`.
 */
const query = new URLSearchParams(location.search)
const root = menuMarksParts(query.get('kind'), query.has('headless'))
const sub = menuMarksParts(query.get('kind'), query.has('headless-sub'))
const surfaceDir = query.get('surface-dir')

// On the page itself, because the surfaces are portaled to its body.
document.documentElement.dir = query.has('rtl') ? 'rtl' : 'ltr'
document.body.dataset['ghostMode'] = query.get('mode') ?? 'light'
</script>

<template>
  <h1>Menu marks</h1>
  <component
    :is="root.kind.bar"
    class="menu-marks"
    v-bind="root.kind.bar === 'div' ? {} : { 'aria-label': 'Document' }"
  >
    <component :is="root.kind.root">
      <component :is="root.kind.trigger" data-testid="trigger">File</component>
      <component
        :is="root.kind.content"
        aria-label="File"
        data-testid="menu"
        v-bind="surfaceDir ? { dir: surfaceDir } : {}"
      >
        <MenuMarksItems :kind="root.kind" />
        <GhostSubmenu>
          <component :is="root.submenuTrigger">More</component>
          <component :is="sub.submenuContent" data-testid="submenu">
            <MenuMarksItems :kind="sub.kind" />
            <GhostSubmenu>
              <component :is="sub.submenuTrigger">Deeper</component>
              <component :is="sub.submenuContent">
                <component :is="sub.kind.item">Deepest</component>
              </component>
            </GhostSubmenu>
          </component>
        </GhostSubmenu>
        <GhostSubmenu>
          <component :is="root.submenuTrigger">
            Own arrow
            <span data-part="expand-indicator" aria-hidden="true">&gt;</span>
          </component>
          <component :is="root.submenuContent">
            <component :is="root.kind.item">Other</component>
          </component>
        </GhostSubmenu>
      </component>
    </component>
  </component>
</template>

<style>
.menu-marks {
  display: flex;
  justify-content: center;
}
</style>
