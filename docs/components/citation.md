# GhostCitation

`GhostCitation` is the `[1]` in "The tower is 330 m tall [1]". It is a real link
to the source, and shows the source's title, description and site on hover and
keyboard focus. Import it from `@ghostvue/themes`. To style it yourself, see
[Advanced: headless composition](#advanced-headless-composition).

## Cite sources in a text {#source-list}

<GhostExample id="citation/source-list" />

Give each marker an `index` and an `href`. The same source keeps the same
`index` wherever you cite it. `title` and `description` are optional: without
them the marker is a plain link, named after the source's site.

### Always show a list of sources {#touch}

A tap on a touch screen follows the link and shows no preview. The list of
sources below the text is where those readers find the full titles, so add one
to every page that cites. For long texts, consider pointing the markers at that
list, with `href="#source-1"`, so readers see the entry before they leave.
The examples give each source link at least 44px of height on touch screens.
In the preview, the site below the divider comes from the address, even if
the supplied title mentions a different site.

## Which addresses are linked {#addresses}

Citation addresses often come from a model or a search result. Only these become
links:

| `href`                                               | Result                                   |
| ---------------------------------------------------- | ---------------------------------------- |
| `https://example.org/a`, `http://…`, `//example.org` | A link. The preview shows `example.org`. |
| `/files/a`, `report.html`, `#source-1`               | A link. No site is shown.                |
| `javascript:…`, `data:…`, `mailto:…`, `file:…`       | Text, no link and no preview             |
| An empty address, `https://`, `https:example.org`    | Text, no link and no preview             |

The text keeps the number and adds the title for screen readers. In development
the console shows [GHOST180](../warnings.md#ghost180). The preview always names
the site the link really leads to, so a misleading title cannot hide it.

A source without an address, such as an uploaded file, can link to its entry in
your list: `href="#source-3"`.

## Put controls in the preview {#custom-preview}

<GhostExample id="citation/custom-preview" />

The `preview` slot replaces the content. From the marker, `Tab` moves into a
preview that has controls. Do not put anything there that readers cannot reach
elsewhere, because touch screens do not show it.

## Cite in a chat message {#chat-message}

<GhostExample id="citation/chat-message" />

`v-html` output cannot contain components, so the text must become Vue nodes. If
your markdown renderer has a hook for custom nodes, return the component from it:

```ts
import { h } from 'vue'
import { GhostCitation } from '@ghostvue/themes'

// `sources` is the list your app got with the reply, by number.
function renderCitation(number: number) {
  const source = sources.get(number)
  return source ? h(GhostCitation, { index: number, ...source }) : `[${number}]`
}
```

A title that arrives later updates the marker in place, and a reader who has
focus on it keeps it.

## Change the texts {#messages}

`messages.label` returns the link's accessible name. Keep the visible text in
it, so that voice control finds the link by what it shows.

```vue
<GhostCitation
  :index="1"
  href="https://example.org/tower"
  title="Tower facts"
  :messages="{
    label: ({ index, title }) => `Reference ${index}: ${title ?? 'untitled'}`,
  }"
/>
```

## Accessibility

- **Every source has its own name.** The link is named "Source 1: Tower facts",
  so a list of links does not read "1, 2, 3". With `target="_blank"` the name
  ends with "(Opens in new tab)".
- **It is a link.** Click, `Enter`, middle click and the context menu work as on
  any link, at once and with the preview open or closed.
- **Keyboard.** The preview opens after 700 ms of focus. `Escape` closes it and
  focus stays on the link.
- **Nothing depends on the preview.** The name already has the title. The preview
  is a non-modal dialog, as in [`GhostHoverCard`](./hover-card.md).
- **Not an exponent.** The marker is raised with CSS and has no `<sup>`.

Screen reader checks with NVDA and VoiceOver, and a tap in Safari on iOS, have
not been done yet.

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, `GhostCitation` from
`@ghostvue/vue` renders the same markup without styles. The default slot replaces
`[1]` and takes text only.

<GhostExample id="citation/headless" />

For a marker that works differently, for example with other delays, build it from
[`GhostHoverCard`](./hover-card.md) with a link trigger.

### Styling hooks

<!-- @generated docs-api:styling/ghost-citation begin -->

<!-- Source: styling in packages/vue/manifests/ghost-citation.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                              | Description                                                                                                                                     |
| --------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostCitation` | `data-part="root"`                | The link (a with an href). Consumer class, style, attributes and listeners land here. A span with data-unlinked when the address is not linked. |
| `GhostCitation` | `data-part="preview-title"`       | The title in the default preview.                                                                                                               |
| `GhostCitation` | `data-part="preview-description"` | The description in the default preview.                                                                                                         |
| `GhostCitation` | `data-part="preview-host"`        | Host the link leads to, in the default preview. Absent for a relative address.                                                                  |
| `GhostCitation` | `data-state="open"`               | data-state on the link while its preview is shown.                                                                                              |
| `GhostCitation` | `data-state="closed"`             | data-state on the link while its preview is hidden. A link without a preview has no data-state.                                                 |
| `GhostCitation` | `data-unlinked` (presence)        | Present when href is not a web address, so the marker is text.                                                                                  |

<!-- @generated docs-api:styling/ghost-citation end -->

## API

<!-- @generated docs-api:vue/ghost-citation begin -->

<!-- Source: packages/vue/manifests/ghost-citation.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                             | Default  | Description                                                                                                 |
| ------------- | -------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------- |
| `description` | `string`                         | —        | A short excerpt for the preview.                                                                            |
| `href`        | `string`                         | Required | The source's address: `http:`, `https:`, relative, or a fragment on this page. Anything else is not linked. |
| `index`       | `number \| string`               | Required | The marker, shown as `[1]`. The same source keeps the same `index` everywhere.                              |
| `messages`    | `Partial<GhostCitationMessages>` | `"{}"`   | Text overrides, merged over the defaults.                                                                   |
| `title`       | `string`                         | —        | The source's title, used in the link's name and the preview. Replaces the native `title` attribute.         |

| Slot      | Slot props                                                                                                               | Description                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `default` | `host: string \| undefined`, `index: number \| string`, `title: string \| undefined`                                     | Replaces `[1]`. Text only; the accessible name still comes from `messages.label`, so keep the visible text part of it. |
| `preview` | `description: string \| undefined`, `host: string \| undefined`, `index: number \| string`, `title: string \| undefined` | Replaces the preview content. May hold links and buttons.                                                              |

<!-- @generated docs-api:vue/ghost-citation end -->

<!-- @generated docs-api:themes/ghost-citation begin -->

<!-- Source: packages/themes/manifests/ghost-citation.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostCitation` API, which it forwards.

<!-- @generated docs-api:themes/ghost-citation end -->
