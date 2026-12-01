/**
 * Consumer CSS for the headless side of the landing page's themed and
 * headless comparison. Each string is both injected into the headless preview
 * (by `LandingHeadlessPreview`) and printed beside it (by `GhostLanding`), so
 * the code a reader sees is exactly the code that styles the preview. The
 * docs-landing e2e reads both back from the page and checks they match.
 *
 * The look is deliberately not GhostVue's: square corners, hard offset
 * shadows, a monospace face and flat yellow and coral fills, the way a team
 * with its own design system would dress the same primitives. Every selector
 * targets the public `data-part` and `data-state` hooks (see
 * docs/architecture/styling.md), so the snippets also show the supported
 * styling contract.
 *
 * Parts and states such as `root` and `checked` are shared by every
 * primitive, so each snippet scopes its selectors with a consumer-owned class
 * (`.my-switch` and so on) set on the component. Copied into an app, the
 * Switch rules then cannot also restyle its buttons or checkboxes. The
 * preview additionally nests the snippet under its own root so it cannot
 * reach the rest of the docs page.
 *
 * Where a state is shown only by a fill or shadow (the active tab, the
 * checked and mixed checkbox), forced-colors mode would repaint it to match
 * the resting state, so those snippets carry the forced-colors block that
 * docs/architecture/styling.md asks of component sheets.
 */
export const landingConsumerCss = {
  tabs: `.my-tabs[data-part='list'] {
  display: flex;
  gap: 0.5rem;
}
.my-tabs [data-part='trigger'] {
  border: 2px solid #1d1d1f;
  font: 700 0.8rem/1.2 ui-monospace, monospace;
  padding: 0.4rem 0.8rem;
  text-transform: uppercase;
}
.my-tabs [data-part='trigger'][data-state='active'] {
  background: #ffd23f;
  box-shadow: 3px 3px 0 #1d1d1f;
}
@media (forced-colors: active) {
  .my-tabs [data-part='trigger'][data-state='active'] {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }
}`,
  switch: `.my-switch[data-part='root'] {
  background: #fff;
  border: 2px solid #1d1d1f;
  box-shadow: 2px 2px 0 #1d1d1f;
  inline-size: 3rem;
  padding: 0;
}
.my-switch [data-part='thumb'] {
  background: #1d1d1f;
  block-size: 1.25rem;
  display: block;
  inline-size: 1.25rem;
}
.my-switch[data-part='root'][data-state='checked'] {
  background: #ffd23f;
}
.my-switch[data-state='checked'] [data-part='thumb'] {
  margin-inline-start: auto;
}`,
  checkbox: `.my-checkbox[data-part='root'] {
  appearance: none;
  background: #fff;
  block-size: 1.25rem;
  border: 2px solid #1d1d1f;
  box-shadow: 2px 2px 0 #1d1d1f;
  inline-size: 1.25rem;
  margin: 0;
}
.my-checkbox[data-part='root'][data-state='checked'] {
  background: #ffd23f radial-gradient(#1d1d1f 30%, #0000 34%);
}
.my-checkbox[data-part='root'][data-state='indeterminate'] {
  background: #ffd23f linear-gradient(#1d1d1f 0 0) center / 60% 3px no-repeat;
}
@media (forced-colors: active) {
  .my-checkbox[data-part='root'] {
    forced-color-adjust: none;
  }
  .my-checkbox[data-part='root'][data-state='checked'] {
    background: Highlight;
  }
  .my-checkbox[data-part='root'][data-state='indeterminate'] {
    background: Canvas linear-gradient(Highlight 0 0) center / 60% 3px no-repeat;
  }
}`,
  button: `.my-button[data-part='root'] {
  background: #ff6b6b;
  border: 2px solid #1d1d1f;
  box-shadow: 3px 3px 0 #1d1d1f;
  color: #1d1d1f;
  font: 700 0.85rem/1.2 ui-monospace, monospace;
  padding: 0.5rem 1rem;
  text-transform: uppercase;
}
.my-button[data-part='root'][data-state='disabled'] {
  background: #e4e0d4;
  box-shadow: none;
  cursor: not-allowed;
}`,
} as const

export type LandingConsumerId = keyof typeof landingConsumerCss
