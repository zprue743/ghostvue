<script setup lang="ts">
import {
  GhostCard,
  GhostCodeBlock,
  GhostCollapsible,
  GhostCollapsibleContent,
  GhostCollapsibleTrigger,
  GhostKbd,
  GhostLink,
  GhostScrollArea,
  GhostTable,
} from '@ghostvue/themes'
import {
  GhostTableBody,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
} from '@ghostvue/vue'

/*
 * Browser fixture for `.ghost-prose` (tests/e2e/prose.spec.ts):
 *
 * - `prose-article` holds every covered element plus embedded components
 *   (themed table, link, kbd, scroll area, code block) and a
 *   `.ghost-not-prose` block.
 *   The embedded ones must keep their own recipes and only take block
 *   spacing from prose.
 * - `prose-on-part` puts the class directly on a component part and
 *   `prose-in-part` on an element inside one; both restore prose.
 * - The nested density section sets density below `<html>`, on the prose
 *   element and on an intermediate ancestor.
 *
 * Wide content (`prose-long-code`) checks that inline code wraps at 320px.
 */
const swatch =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="400"><rect width="1600" height="400" fill="#ccd"/></svg>',
  )
</script>

<template>
  <article class="ghost-prose" data-testid="prose-article">
    <h1 data-testid="prose-h1">Ledger handbook</h1>
    <p data-testid="prose-first-p">
      Ledger keeps <strong data-testid="prose-strong">every invoice</strong>
      in one place. Read the
      <a href="#prose-h2" data-testid="prose-link">setup guide</a>, then press
      <kbd data-testid="prose-kbd">Ctrl</kbd> +
      <kbd><kbd>Shift</kbd>+<kbd>P</kbd></kbd> to open commands. Run
      <code data-testid="prose-code">ledger sync</code> to import.
    </p>
    <p>
      <em>Emphasis</em>, <i>idiom</i>, <b>bold</b>,
      <small data-testid="prose-small">fine print</small>,
      <mark data-testid="prose-mark">highlight</mark>,
      <abbr title="Value added tax" data-testid="prose-abbr">VAT</abbr>,
      H<sub>2</sub>O, x<sup>2</sup>, <del>old</del> and <ins>new</ins>.
    </p>
    <p data-testid="prose-long-code-p">
      Long identifier:
      <code data-testid="prose-long-code"
        >LEDGER_EXPORT_SCHEDULED_RETRY_MAXIMUM_ATTEMPTS_BEFORE_NOTIFICATION</code
      >.
    </p>
    <h2 id="prose-h2" data-testid="prose-h2">Setup</h2>
    <p data-testid="prose-after-h2">Install the worker and start it.</p>
    <h3 data-testid="prose-h3">Lists</h3>
    <ul data-testid="prose-ul">
      <li data-testid="prose-li">
        Invoices
        <ul data-testid="prose-nested-ul">
          <li>Drafts</li>
          <li>Sent</li>
        </ul>
      </li>
      <li>Payments</li>
    </ul>
    <ol start="3" reversed data-testid="prose-ol">
      <li>Third</li>
      <li>Second</li>
    </ol>
    <ul>
      <li>
        <input type="checkbox" checked disabled aria-label="Done" /> Task done
      </li>
      <li>
        <input type="checkbox" disabled aria-label="Not done" /> Task open
      </li>
    </ul>
    <h4 data-testid="prose-h4">Terms</h4>
    <dl>
      <dt data-testid="prose-dt">Draft</dt>
      <dd data-testid="prose-dd">An invoice that has not been sent.</dd>
    </dl>
    <h5 data-testid="prose-h5">Quote</h5>
    <blockquote data-testid="prose-blockquote">
      <p>Retries never charge a removed card.</p>
    </blockquote>
    <h6 data-testid="prose-h6">Code</h6>
    <pre
      data-testid="prose-pre"
    ><code>docker compose up -d ledger worker</code></pre>
    <hr data-testid="prose-hr" />
    <table data-testid="prose-table">
      <caption data-testid="prose-caption">
        Plans
      </caption>
      <thead>
        <tr>
          <th scope="col" data-testid="prose-th">Plan</th>
          <th scope="col">Seats</th>
        </tr>
      </thead>
      <tbody>
        <tr data-testid="prose-tr">
          <td data-testid="prose-td">Team</td>
          <td>10</td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td>Total</td>
          <td>10</td>
        </tr>
      </tfoot>
    </table>
    <figure data-testid="prose-figure">
      <img :src="swatch" alt="Swatch" data-testid="prose-img" />
      <figcaption data-testid="prose-figcaption">A wide image.</figcaption>
    </figure>

    <p data-testid="prose-before-table">Embedded components follow.</p>
    <GhostTable data-testid="embedded-table">
      <GhostTableHead>
        <GhostTableRow>
          <GhostTableHeaderCell data-testid="embedded-th"
            >Invoice</GhostTableHeaderCell
          >
        </GhostTableRow>
      </GhostTableHead>
      <GhostTableBody>
        <GhostTableRow>
          <GhostTableCell data-testid="embedded-td">INV-1</GhostTableCell>
        </GhostTableRow>
      </GhostTableBody>
    </GhostTable>
    <p data-testid="prose-after-table">
      A themed
      <GhostLink href="#prose-h2" data-testid="embedded-link">link</GhostLink>
      and key <GhostKbd data-testid="embedded-kbd">Esc</GhostKbd>.
    </p>
    <GhostScrollArea
      label="Wide plans"
      orientation="horizontal"
      data-testid="embedded-scroll-area"
    >
      <table>
        <tbody>
          <tr>
            <td data-testid="embedded-scroll-td">Inside a scroll area</td>
          </tr>
        </tbody>
      </table>
    </GhostScrollArea>
    <GhostCodeBlock
      code="pnpm add @ghostvue/vue"
      language="sh"
      data-testid="embedded-code-block"
    />
    <div class="ghost-not-prose" data-testid="not-prose">
      <h2 data-testid="not-prose-h2">Not prose</h2>
      <p data-testid="not-prose-p">Plain text.</p>
    </div>
    <p data-testid="prose-after-not-prose">Back to prose.</p>
  </article>

  <section aria-label="Prose on and inside component parts">
    <GhostCollapsible default-open>
      <GhostCollapsibleTrigger data-themed>Details</GhostCollapsibleTrigger>
      <GhostCollapsibleContent
        data-themed
        class="ghost-prose"
        data-testid="prose-on-part"
      >
        <h2 data-testid="prose-on-part-h2">On a part</h2>
        <p>
          <code data-testid="prose-on-part-code">ledger sync</code> or
          <GhostKbd data-testid="prose-on-part-kbd">Esc</GhostKbd>
        </p>
      </GhostCollapsibleContent>
    </GhostCollapsible>
    <GhostScrollArea
      label="Release notes"
      class="ghost-prose"
      data-testid="prose-on-scroll-area"
    >
      <h2 data-testid="prose-on-scroll-area-h2">On a scroll area</h2>
    </GhostScrollArea>
    <!-- Third-party parts: only GhostVue's own shells continue prose. -->
    <div class="ghost-prose" data-part="root" data-testid="third-party-part">
      <div data-part="editor-inner">
        <h2 data-testid="third-party-inner-h2">Editor heading</h2>
      </div>
      <div data-part="viewport">
        <h2 data-testid="third-party-viewport-h2">Viewport heading</h2>
      </div>
    </div>
    <GhostCard>
      <div class="ghost-prose" data-testid="prose-in-part">
        <h2 data-testid="prose-in-part-h2">Inside a part</h2>
        <p><code data-testid="prose-in-part-code">ledger sync</code></p>
      </div>
    </GhostCard>
  </section>

  <!--
    Density nested below <html>. "self" and "ancestor" set it on the prose
    element and on a plain ancestor; the "host" variants set it on an element
    that is also a token host (.ghost-theme), which the token stylesheet does
    not honor yet while <html> carries data-ghost-mode.
  -->
  <section aria-label="Nested density">
    <article
      class="ghost-prose"
      data-ghost-density="spacious"
      data-testid="prose-density-self"
    >
      <p>First.</p>
      <p data-testid="prose-density-self-p">Second.</p>
    </article>
    <div data-ghost-density="spacious">
      <article class="ghost-prose">
        <p>First.</p>
        <p data-testid="prose-density-ancestor-p">Second.</p>
      </article>
    </div>
    <article
      class="ghost-theme ghost-prose"
      data-ghost-density="spacious"
      data-testid="prose-density-host-self"
    >
      <p>First.</p>
      <p data-testid="prose-density-host-self-p">Second.</p>
    </article>
    <div class="ghost-theme" data-ghost-density="spacious">
      <article class="ghost-prose">
        <p>First.</p>
        <p data-testid="prose-density-host-ancestor-p">Second.</p>
      </article>
    </div>
  </section>
</template>
