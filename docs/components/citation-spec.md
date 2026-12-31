---
schemaVersion: 1.0.0
component: GhostCitation
components:
  - GhostCitation
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the GhostCitation specification (C1–C9) for 0.9.0 on 2026-12-25, with the changes from an independent review applied. The specification was merged in PR #1083: https://github.com/zprue743/ghostvue/pull/1083. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-citation.manifest.json
  - packages/themes/manifests/ghost-citation.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostCitation specification

> [!NOTE]
> **Status:** Approved on 2026-12-25 by zprue743 for `0.9.0`. Rules are numbered C1 to C9
> so tests and reviews can cite them.

## Purpose and user problems

Assistant replies, reports and help articles cite sources inline: "The tower is
330 m tall [1]." The reader wants to know what `[1]` is without losing their
place, and to open it when it matters.

`GhostCitation` is that marker: a real link to the source, with a small preview
of its title and description on hover and keyboard focus.

[`GhostHoverCard`](/specs/hover-card) with a link trigger already gives the
preview, its timing and its keyboard rules. Built by hand on top of it, the
marker usually goes wrong in three ways: ten links on the page are all named
"1", a touch user has no way to see the title, and a model-written `javascript:`
address becomes a working link. This component fixes the name, the destination
and the missing-data cases.

## Non-goals

- **The list of sources.** The app renders it as a normal list. It is where
  touch readers find the titles ([C8](#mobile-and-touch)).
- **Finding citations in text.** The app or its markdown renderer turns `[1]`
  into a component. `v-html` output cannot contain components.
- **Fetching titles or descriptions.** The app passes what it has.
- **Numbering.** The app decides that two citations are the same source.
- **A source without an address**, such as an uploaded file. Link to its entry
  in the source list (`href="#source-3"`).
- **Opening the preview by tap or click.** That is `GhostPopover`. A tap on a
  link follows it, as decided for the hover card.
- **Bibliography formats** and footnote back-links.

## Public API

### Props and configuration

| Prop          | Type                             | Default     | Contract                                                                                                                         |
| ------------- | -------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `index`       | `number \| string`               | required    | The marker, shown as `[1]`. The same source keeps the same `index` everywhere.                                                   |
| `href`        | `string`                         | required    | The source's address: `http:`, `https:`, relative, or a fragment on this page. Anything else is not linked ([C2](#destination)). |
| `title`       | `string \| undefined`            | `undefined` | The source's title. Used in the link's name and the preview. Replaces the native `title` attribute, which is not supported here. |
| `description` | `string \| undefined`            | `undefined` | A short excerpt for the preview.                                                                                                 |
| `messages`    | `Partial<GhostCitationMessages>` | `{}`        | Text overrides, merged over the defaults.                                                                                        |

```ts
interface GhostCitationSource {
  index: number | string
  title: string | undefined
  /** Host the address names, without a leading `www.`; undefined for a relative address. */
  host: string | undefined
}

interface GhostCitationMessages {
  /** Accessible name of the link. */
  label: (source: GhostCitationSource & { newTab: boolean }) => string
}
```

The default `label` gives `Source 1: <title>`. Without a title it uses the host,
`Source 1: example.org`, and without either it is `Source 1`. With
`target="_blank"` it adds ` (Opens in new tab)`, the wording of `GhostLink`.

Native attributes and listeners fall through to the link: `target`, `rel`, `id`,
`class`, `aria-label`, `@click`. With `target="_blank"`, `noopener` and
`noreferrer` are added to `rel` and other tokens are kept, as `GhostLink` does.
A consumer `aria-label` replaces the default name.

Exports from `@ghostvue/vue`: `GhostCitation` and the types
`GhostCitationProps`, `GhostCitationSource`, `GhostCitationMessages`,
`GhostCitationSlots` and `GhostCitationExposed`. `@ghostvue/themes` exports a
themed `GhostCitation` with the same API. There is no composable: a custom
marker is a `GhostHoverCard` with a link trigger.

### v-model contracts

None. The preview's open state is internal. An app that needs to control it uses
`GhostHoverCard`.

### Events, callbacks, slots, and exposed methods

No events. Following the link is the browser's, and a native `@click` listener
sees it first. A single-page app that wants its router to handle a relative link
does so in that listener.

| Slot      | Slot props                            | Contract                                                                                                                                             |
| --------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default` | `{ index, title, host }`              | Replaces `[1]`, for example with a site name. Text only; the accessible name still comes from `messages.label`, so keep the visible text part of it. |
| `preview` | `{ index, title, host, description }` | Replaces the preview content. May hold links and buttons; the hover card's `Tab` rules then apply.                                                   |

Exposed: `element` (the link), `focus(options?)` and `blur()`.

## State model

### Destination

- **C1. It is a link first.** The marker is an `<a href>` in the server markup.
  Click, `Enter`, middle click, the context menu and "copy link" are the
  browser's own. The preview never delays or replaces them.
- **C2. Only web addresses are linked.** Citation addresses often come from a
  model or a search result. `href` is resolved with the URL parser against a
  fixed placeholder address, never the current page, and only `http:` and
  `https:` results are linked. Relative addresses and fragments pass, and the
  server and the browser always agree. For anything else, including
  `javascript:`, `data:` and text the parser rejects, the marker renders as a
  `<span>` with the same visible text, no link and no preview, and development
  logs a warning. The title, or a consumer `aria-label`, becomes visually hidden
  text there, because an element without a role cannot take a name. `focus()`
  and `blur()` do nothing.

### Preview

- **C3. A preview needs something to show.** There is one when `title`,
  `description` or the `preview` slot is given. Without them the marker is a
  plain link with no `aria-haspopup`, `aria-expanded` or `aria-controls`.
- **C4. The host is always shown.** The default preview has the title, the
  description and the host the link really goes to, so a title cannot pass for
  another site. A relative address shows no host. An absolute one always does,
  also when it points to the current site, because the server cannot tell.
- **C5. Late data keeps the link.** When a title arrives later, or `href`
  changes to another linked address, the same `<a>` element is kept, so focus is
  not lost. If the link already has focus or the pointer at that moment, the
  preview opens the next time it gets either.

Opening and closing follow `GhostHoverCard` with its default delays: after 700
ms of hover or focus, and 300 ms after both have left.

### Loading, empty, disabled, read-only, and error states

None. An app still loading a title passes nothing and gets C3.

### Async behavior

None of its own. The timers belong to the hover card, which clears them on
unmount.

## Consumer data

Strings, read on render and never changed. They render as escaped text. A
`preview` slot that uses `v-html` owns making it safe.

## Accessibility contract

### Semantics and relationships

- **C6. Every source has its own name.** The link's `aria-label` comes from
  `messages.label`, so a list of links reads "Source 1: …", "Source 2: …". It
  contains the visible number, so voice control finds it. Two markers for the
  same source have the same name and the same address, which is correct.
- With a preview, the link has the hover card's `aria-haspopup="dialog"`,
  `aria-expanded` and `aria-controls`, and the preview is a non-modal
  `role="dialog"` named by the link.
- No `<sup>`. The recipe raises the marker with CSS, so it is not read as an
  exponent.

### Keyboard interaction

| Key      | Behavior                                                                                                                                 |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `Tab`    | Reaches each marker in reading order. The preview opens after the delay. From the marker, moves on, or into a preview that has controls. |
| `Enter`  | Follows the link.                                                                                                                        |
| `Escape` | Closes the preview. Focus stays on the link, and the preview stays closed until focus or the pointer returns.                            |

### Focus behavior

- **C7. Focus stays put.** Opening and closing never move focus from the link,
  except that closing from inside a custom preview returns it to the link.

### Assistive technology expectations

The name alone says what the source is. A screen reader user does not need the
preview, which repeats the title and adds the description.

## Rendering and customization

```html
<a
  class="ghost-citation"
  data-part="root"
  href="https://example.org/tower"
  aria-label="Source 1: Tower facts"
  aria-haspopup="dialog"
  aria-expanded="false"
  >[1]</a
>
```

The preview is a `GhostHoverCardContent` with the class
`ghost-citation-preview`, holding `data-part` `preview-title`,
`preview-description` and `preview-host`. The root has `data-state` from the
hover card, and `data-unlinked` when C2 applies.

Stable hooks: those classes, parts and attributes.

The themed recipe draws a small raised marker that does not change the line
height and stays `display: inline`, so it is not pushed to a line of its own. It
keeps the brackets, so the marker is not recognizable by color alone and copied
text reads "tall [1]". The preview uses the hover card's surface, cuts the
description after four lines, and wraps long titles. A rule separates the
parsed destination from any title or description. The marker has a minimum
type size of `xs` and keeps the bracketed number together in bidirectional
text. The title and excerpt each follow their own text direction. The parsed
hostname reads left to right.

## Environment behavior

### SSR and hydration

The link and its name are in the server markup. The preview renders only when
open.

### Mobile and touch

- **C8. Touch needs a source list.** A tap follows the link and shows no
  preview. The documentation therefore requires a visible list of sources with
  full titles for any page that cites, and the example has one. Fragment links
  (`#source-1`) are a good choice where readers should see the entry before
  leaving the page.
- On coarse pointers the recipe enlarges the marker's target with padding that
  does not move the text. The focus ring sits inside that padding. The
  examples give source list links a full touch target. Inline links are exempt from the minimum target size,
  so this is a help, not a guarantee.

## Performance

A closed citation is one link. A reply with a hundred of them adds no observers,
no document listeners and no preview elements.

## Composition

`GhostHoverCard` and its parts, the `rel` handling of `GhostLink`, and
`useGhostId`. Neither component changes. The hover card's trigger always sets
its dialog attributes, so the citation gives it one internal link component as
`as` in every state, and that component leaves the attributes out when there is
no preview. This is also what keeps the element for C5.

```vue
<p>
  The tower is 330 m tall
  <GhostCitation
    :index="1"
    href="https://example.org/tower"
    title="Tower facts"
    description="Height, history and visiting hours."
  />.
</p>

<h3 id="sources">Sources</h3>
<ol aria-labelledby="sources">
  <li id="source-1"><a href="https://example.org/tower">Tower facts</a></li>
</ol>
```

## Test plan

| Rule  | What would break it                                           | Evidence                                                                               |
| ----- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| C1 C5 | A click only opens the preview, or a late title drops focus.  | Browser test: `Enter` and click navigate at once. Focus kept while a title is set.     |
| C2    | `javascript:` or `java\nscript:` in `href` runs.              | Vue and SSR tests over a list of addresses, including case, whitespace and controls.   |
| C3    | A link that announces a dialog that never opens.              | Vue test with no title, no description and no slot.                                    |
| C4    | A title "example.org" on a link to another host.              | Vue test that the shown host is the parsed one.                                        |
| C6    | Three links named "1".                                        | Browser test of role and name for three sources, one cited twice, one without a title. |
| C7    | `Escape` moves focus to the page, or the preview opens again. | Browser test with `toBeFocused()`.                                                     |
| C8    | The example hides titles from touch readers.                  | Touch test: a tap follows the link. The example's list has every title.                |
| C9    | The preview covers the page after the reply is re-rendered.   | Browser test that removes a citation while its preview is open.                        |

**C9. Removal closes it.** A citation that unmounts, or loses its preview data
while open, leaves no preview behind. Losing the data closes the preview's state
too, so it does not come back by itself when the data returns.

- SSR and hydration with and without a preview, and for C2.
- axe with the preview open and closed, right-to-left, forced colors, in
  Chromium, Firefox and WebKit.
- Types: `index` and `href` are required, slot props are typed.
- Visual baselines from the examples, with `pnpm test:visual:docker`.
- Manual before `stable`: NVDA with Firefox, VoiceOver with Safari, and a tap in
  Safari on iOS.

## Documentation plan

`docs/components/citation.md` with a cited paragraph and its source list, a
custom preview, sources without titles, and a citation inside a chat message. It
explains C2 and C8, and how a markdown renderer that outputs Vue nodes maps
`[1]` to the component.

## Compatibility and release impact

Additive: a new component and a new recipe in `default.css`. Minor Changesets
for `@ghostvue/vue` and `@ghostvue/themes`. After release, the default name, the
bracketed marker and the address rule are public behavior. Allowing another
address scheme later is additive.

## Open architectural questions

None. The choice a reviewer may want to change is C2: the component refuses
addresses that `GhostLink` would accept, because citation addresses are usually
not written by the app.
