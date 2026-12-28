<script setup>
import { ref } from 'vue'

import '@ghostvue/themes/default.css'
import { startThemeTransition } from '../../packages/themes/src/start-theme-transition'

const stage = ref(null)
const stageMode = ref('light')
const stageModes = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: null, label: 'System' },
]

async function crossfade(mode) {
  stageMode.value = mode
  if (stage.value) await startThemeTransition(stage.value, mode)
}
</script>

# Motion

GHO-65 recipes on top of the [token catalog](./tokens.md). Components consume
semantic `--ghost-*` variables. `data-motion` attributes are documented utilities
in `@ghostvue/themes` default CSS. They are not per-component tokens.

Set `--ghost-motion-intensity` (0–1, default 1) on any subtree to scale every
duration without rewriting each property. Modes still nest through
`data-ghost-mode`.

A loop is never over, so a shorter one would only turn faster. The shared
spinner period, `--ghost-action-spinner-duration`, is 700ms for every intensity
above 0, and nothing loops on it at 0. That covers spinners, loading buttons,
progress without a value and the `active` band. Set the token for another pace.
The update of a progress bar with a value ends, so it does scale: it starts at
the same pace in every theme, built-in or made with
[`defineTheme`](./define-theme.md), and changing Calm from 0.6 to 0.3 on a
subtree halves it. The skeleton shimmer, chat typing dots and the pulses of
reasoning and tool calls use other tokens and still scale.

## Durations and easing

| Token                        | Use                                     |
| ---------------------------- | --------------------------------------- |
| `motion.duration.instant`    | Snap with no interpolation              |
| `motion.duration.fast`       | Color, opacity, and control transitions |
| `motion.duration.moderate`   | Default enter                           |
| `motion.duration.slow`       | Large surfaces                          |
| `motion.duration.expressive` | Emphasized / looping motion             |
| `motion.easing.standard`     | Symmetric default                       |
| `motion.easing.decelerate`   | Enters                                  |
| `motion.easing.accelerate`   | Exits                                   |

## Springs

`gentle`, `snappy`, and `bouncy` are authored as stiffness / damping / mass
and compiled to CSS `linear()` plus a settle duration
(`--ghost-motion-spring-gentle-duration`, and the same for snappy and bouncy).
Use the easing string as `animation-timing-function` or
`transition-timing-function`, and the settle duration as the duration.

## Choreography

- **Exits run faster than enters.** `motion.exit.duration` aliases fast;
  `motion.enter.duration` aliases moderate. Arrivals get time to land;
  departures get out of the way.
- **Stagger from the trigger.** Offset each item by `n * var(--ghost-motion-stagger)`.
  Under reduced motion stagger becomes 0 so the group appears together.
- **Animate from the trigger origin.** Set `transform-origin` (or
  `transform-box`) on the moving surface to the point that opened it — the
  button, the row, the caret — instead of the viewport center.

```css
.menu {
  transform-origin: var(--menu-origin, top left);
  transition:
    opacity var(--ghost-motion-enter-duration) var(--ghost-motion-enter-easing),
    transform var(--ghost-motion-enter-duration)
      var(--ghost-motion-enter-easing);
}

.menu[data-state='closed'] {
  opacity: 0;
  transform: translateY(var(--ghost-motion-translate))
    scale(var(--ghost-motion-scale));
  transition-duration: var(--ghost-motion-exit-duration);
  transition-timing-function: var(--ghost-motion-exit-easing);
}
```

Under `prefers-reduced-motion: reduce`, translate becomes `0px` and scale
becomes `1`, so the same rule fades without moving. Fade duration stays 80ms
so the state change is still visible.

Breadcrumb, CodeBlock, Input, Link, RadioGroup, Tabs, and ToggleGroup go
further: their color, border, and focus ring changes happen at once. So do the
Switch track, hover layer, and thumb, and the Checkbox box, press, and marks.

## Switch and checkbox

The Switch thumb travels on the snappy spring. It passes its stop slightly and
stays inside the track. The Checkbox box shrinks to 80% while pressed, five
times the change of `--ghost-motion-scale`, and springs back as the check lands.
Only the painted box scales, so the hit target and its neighbors stay still. The
mixed bar grows from its center. Nothing animates on first render.

## Segmented control

The highlight of a SegmentedControl slides and resizes on the gentle spring,
which never overshoots, so it stays inside the track. It appears and disappears
at once when a selection starts or is cleared.

## Overlay entry and exit

The default theme fades in Dialog, Popover, HoverCard, Select, Combobox,
DropdownMenu, ContextMenu, Menubar, and CommandPalette surfaces. With motion
enabled, they also scale from 98% over the fast duration (120ms by default).
Dialog and DatePicker slide 4px instead so controls such as date cells keep
their full size. The slide uses the snappy spring, so the surface settles into
place after its fade. A dialog takes focus and input from the first frame, and
closing it early starts the exit from wherever it is. Popover
scales from `--ghost-motion-scale` (96%) on the same spring. Drawer slides in
from its edge on the gentle spring, which never overshoots, so no gap opens at
the edge. Reduced motion keeps an opacity-only fade.

Dialog, Drawer, Popover, HoverCard, CommandPalette, DatePicker, DropdownMenu,
ContextMenu, Menubar, Submenu, Select, and Combobox surfaces (and the Dialog, Drawer, and CommandPalette backdrops) also animate out. On
close, the headless part switches the surface to `data-state="closed"` and
[`GhostPresence`](../components/presence.md) keeps it mounted only while its
own CSS transition runs. The theme's `[data-state='closed']` rules mirror the
entry and are never slower than it, over `--ghost-motion-exit-duration` with
`--ghost-motion-exit-easing`:

| Surface                              | Exit                                    |
| ------------------------------------ | --------------------------------------- |
| Dialog, DatePicker                   | Fade out and slide back 4px             |
| Drawer                               | Fade out and slide to its anchored edge |
| Popover, HoverCard, CommandPalette   | Fade out and scale to 98%               |
| DropdownMenu, ContextMenu, Menubar   | Fade out and scale to 98%               |
| Submenu, Select, Combobox            | Fade out and scale to 98%               |
| Dialog, Drawer, CommandPalette scrim | Fade out                                |

Under reduced motion, exits fade over `--ghost-motion-fade-duration` with no
travel or scale. Focus, `Escape`, scroll lock, and background `inert` release
the moment an overlay closes; the departing surface is `inert` and ignores the
pointer while it fades. With `--ghost-motion-intensity: 0` (or no theme), the
exit has no duration and the surface unmounts in the same frame.

## Intensity

```css
.quiet-panel {
  --ghost-motion-intensity: 0.5;
}
```

Every duration on that subtree, including nested springs, halves, except the
period of spinner loops. `0` freezes
interpolation; state changes remain in the end values.

## Live readings

A value that changes many times a second, such as an input level, needs the
same motion rules plus a readable status, a pause, and a way to stop work
nobody can see. This example uses app-supplied samples from a seeded test
signal, so you can try it without a microphone. Move the slider to change the
input.

<GhostExample id="slider/input-level-meter" />

- **Status.** The text says "Quiet" or "Signal detected" and is a polite
  status. Hysteresis keeps it steady: a quiet input must reach 30% to count as
  a signal, and a signal must fall below 15% to count as quiet. The test
  signal moves up to 6% either way, which stays inside that gap. The meter
  (`role="meter"`) is named "Input level", and its value text includes the
  status.
- **Motion.** The fill scales over `--ghost-motion-duration-fast` with
  `--ghost-motion-easing-standard`, so `--ghost-motion-intensity` on any
  ancestor scales it. Under `prefers-reduced-motion: reduce`, or with
  intensity `0`, the bar stays still and moves only when the status changes.
  The status text still updates.
- **Pause.** Pause keeps the last reading on the bar and in the text, marked
  "Paused". The input is still sampled, so Resume shows the current input
  immediately. The button keeps focus while its name changes between Pause
  and Resume.
- **Visibility and cleanup.** When the meter is offscreen or the tab is
  hidden, the example cancels its sample subscription and any pending frame,
  then subscribes again when the meter is visible. A user's pause stays in
  effect after that. Unmounting removes the sample timer, frame callback,
  intersection observer, and visibility and reduced-motion listeners. The
  server render uses the slider's default level, so hydration starts from the
  same reading.

### Sample rate and frame time

The test signal emits one sample every 50 ms (20 per second) from the fixed
seed `0x5eed`, so the sequence of fluctuations is the same on every run. Samples that arrive within one frame are combined, so
the bar repaints at most once per frame and only after a new sample. The fill
changes `transform`, so a repaint does not trigger layout.

To check sample rate and frame time, build the docs and playground, then
run the browser checks:

```bash
pnpm --filter @ghostvue/playground build
NODE_OPTIONS=--max-old-space-size=8192 pnpm docs:build
pnpm exec playwright test tests/e2e/docs-input-level-meter.spec.ts -g "sample rate|frame time"
```

With a paused page clock, the test checks that one second produces 20
samples and no more than 20 frame callbacks. It also checks that the median
interval between real animation frames stays under 20 ms while the meter
updates. To profile by hand, open `/examples.html?id=slider/input-level-meter`
in the playground. Record five seconds in the browser's performance panel and
confirm the meter's frame work does not include layout.

## Live demos

These reuse `data-motion` timing functions. Travel, duration, and replay are
demo-local so easing can be compared across the full track — production recipes
still move `4.5rem` in 120–1204ms. Replay remounts every row together. The first
run waits until the board is on screen.

<MotionReplayDemo />

## Theme crossfade helper

`startThemeTransition` is a small optional export from `@ghostvue/themes`. It
changes `data-ghost-mode`, and if you ask for it the palette and the density, in
one crossfade of the page. Without the View Transitions API or with reduced motion
it changes the attributes immediately. For a complete settings panel, how to store
the choice and every rule of the helper, see
[switching themes](./switching.md).

Pass `'light'` or `'dark'` to set a mode, or `null` to remove the attribute, so
one helper covers a Light, Dark and System switch:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { startThemeTransition } from '@ghostvue/themes'

const modes = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: null, label: 'System' },
] as const

type Mode = (typeof modes)[number]['value']

const mode = ref<Mode>(null)

async function selectMode(next: Mode) {
  mode.value = next
  // Your theme host. Here, <html class="ghost-theme">.
  await startThemeTransition(document.documentElement, next)
}
</script>

<template>
  <div role="group" aria-label="Color mode">
    <button
      v-for="option in modes"
      :key="option.label"
      type="button"
      :aria-pressed="mode === option.value"
      @click="selectMode(option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
```

`null` removes `data-ghost-mode` from that element and nothing else. The element
then takes the mode of its nearest ancestor that sets `data-ghost-mode`, and
follows the system preference only when no ancestor sets one. For a switch that
should reach the system preference, pass the outermost element that carries the
attribute.

Try it on this card. This page sets a mode on its root element, so **System**
returns the card to the mode picked in the site header, not directly to your
system's.

<div
  ref="stage"
  class="ghost-theme demo-stage"
  data-ghost-mode="light"
  data-testid="motion-docs-stage"
>
  <p id="motion-docs-stage-label">Nested mode on this card.</p>
  <div role="group" aria-labelledby="motion-docs-stage-label">
    <button
      v-for="option in stageModes"
      :key="option.label"
      type="button"
      class="demo-play"
      :aria-pressed="stageMode === option.value"
      :data-testid="`motion-docs-mode-${option.label.toLowerCase()}`"
      @click="crossfade(option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</div>

## Playground

The playground Motion section uses the same recipes, an intensity slider, and
the crossfade helper. Reduced-motion browser tests assert computed button
transitions and collapsed translate/scale tokens.

<style>
.demo-play {
  background: var(--ghost-action-primary-bg, #1d4ed8);
  border: 0;
  border-radius: 0.5rem;
  color: var(--ghost-action-primary-fg, #fff);
  cursor: pointer;
  font: inherit;
  margin-inline-end: 0.4rem;
  padding: 0.4rem 0.75rem;
}
.demo-play[aria-pressed='true'] {
  text-decoration: underline 2px;
  text-underline-offset: 0.25em;
}
.demo-stage {
  border-radius: 1rem;
  margin: 1rem 0 1.5rem;
  padding: 1rem;
}
.demo-stage p {
  margin-block: 0 0.75rem;
}
</style>
