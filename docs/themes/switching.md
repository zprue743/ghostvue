# Switching themes

Let people choose a palette, a light or dark mode and a density, and keep that
choice for their next visit. Three attributes on the theme host hold it:
`data-ghost-theme`, `data-ghost-mode` and `data-ghost-density`. GhostVue changes
them for you. Your app decides where the choice is stored.

In Nuxt, use the module's [`theme` option](../auto-imports.md#nuxt-theme) and its
[color mode](../auto-imports.md#nuxt-color-mode) instead of the script and the
cookie on this page.

## Add the settings {#settings}

<GhostExample id="segmented-control/theme-settings" />

`startThemeTransition` writes the attributes and crossfades the page. **System**
and the **Palette** density are `null`, which removes the attribute. The example
styles one card, so its System choice returns to the mode of this site. In your
app, pass `document.documentElement` and put `class="ghost-theme"` on `<html>`.

Every palette you offer must be [loaded](./default.md#load-palettes-on-demand)
before you switch to it.

To build the options from what is installed, `@ghostvue/themes` exports the names
as lists: `themeNames` holds `default` and every palette in the package,
`flagshipThemes` holds the palettes without `default`, and `tokenModes` holds
`light` and `dark`.

## Restore the choice before the first paint {#first-paint}

If your app restores the choice after it starts, the page flashes in the wrong
colors first. Put this script in the `<head>` of your HTML, before your
stylesheets and your app. It reads what the example above stores.

```html
<script>
  try {
    const saved = JSON.parse(localStorage.getItem('appearance')) ?? {}
    const allowed = {
      theme: ['default', 'calm', 'mono'],
      mode: ['light', 'dark'],
      density: ['compact', 'spacious'],
    }
    for (const key in allowed) {
      if (allowed[key].includes(saved[key])) {
        document.documentElement.setAttribute(`data-ghost-${key}`, saved[key])
      }
    }
  } catch {
    // Storage is blocked or holds something else. The page keeps its defaults.
  }
</script>
```

- A value that is not in `allowed`, such as a palette you removed, is ignored.
- Restore only palettes that are in your initial CSS. For one that loads on
  demand, see [server rendering and persisted choices](./default.md#server-rendering-and-persisted-choices).
- With a Content Security Policy, give the script a nonce or allow its hash.
- Do not use `startThemeTransition` here. A first paint has nothing to fade from.

## Use a cookie with server rendering {#cookie}

A server cannot read `localStorage`, but it can read a cookie and render the
attributes into the HTML. The page then needs no inline script. In the settings,
replace **both** uses of `localStorage`. If you replace only the write, the settings
start from their defaults and undo what the server rendered.

```ts
/** Instead of `localStorage.getItem(storageKey)`. */
export function readChoice(): string | null {
  const entry = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('appearance='))
  return entry ? decodeURIComponent(entry.slice('appearance='.length)) : null
}

/** Instead of `localStorage.setItem(storageKey, value)`. */
export function writeChoice(value: string): void {
  document.cookie = `appearance=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`
}
```

On the server, read it and check every value, because anyone can edit a cookie:

```ts
const allowed: Record<string, readonly string[]> = {
  theme: ['default', 'calm', 'mono'],
  mode: ['light', 'dark'],
  density: ['compact', 'spacious'],
}

/** Attributes for `<html>`, from the `Cookie` header of the request. */
export function themeAttributes(cookies = ''): string {
  try {
    const value = /(?:^|;\s*)appearance=([^;]*)/.exec(cookies)?.[1] ?? '%7B%7D'
    const saved = JSON.parse(decodeURIComponent(value)) as Record<
      string,
      string
    >
    return Object.keys(allowed)
      .filter((key) => allowed[key]?.includes(saved[key] ?? ''))
      .map((key) => ` data-ghost-${key}="${saved[key]}"`)
      .join('')
  } catch {
    return ''
  }
}
```

```ts
const html = template.replace(
  '<html class="ghost-theme"',
  (tag) => tag + themeAttributes(request.headers.cookie),
)
```

A page that differs by cookie must not be shared by a cache. Send
`Vary: Cookie`, or `Cache-Control: private`.

## The transition helper {#start-theme-transition}

```ts
import { startThemeTransition } from '@ghostvue/themes'

await startThemeTransition(document.documentElement, {
  theme: 'calm',
  mode: 'dark',
  density: 'compact',
})

// A mode on its own.
await startThemeTransition(document.documentElement, 'dark')
```

- **One crossfade.** All the attributes you pass change together. A key you leave
  out keeps its attribute, and `null` removes it.
- **The newest request wins.** A request during a crossfade is written at once and
  starts no second one.
- **It always arrives.** Without the View Transitions API, with reduced motion, or
  when the browser does not start the crossfade within 500 ms, the attributes
  change without one.
- **The promise** resolves when the attributes are written and the crossfade has
  ended or was skipped. It does not reject because a crossfade was skipped.
- **The whole page fades**, also when you pass a nested element. The duration and
  easing come from the [motion tokens](./motion.md) of the root element.
- **Palette names are not checked.** A name whose CSS is not loaded leaves the
  element [without its colors](./default.md#several-palettes).

`null` removes the attribute from that element and nothing else. A nested element
then takes the value of its nearest ancestor that sets one:

```html
<html class="ghost-theme" data-ghost-mode="dark">
  <!-- After `startThemeTransition(card, null)`, this card is dark. -->
  <div class="ghost-theme" id="card" data-ghost-mode="light">…</div>
</html>
```

`data-ghost-theme` is the exception: an element with the `ghost-theme` class and
no `data-ghost-theme` uses the `default` palette.
