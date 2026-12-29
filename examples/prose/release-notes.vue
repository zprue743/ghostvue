<script setup lang="ts">
/*
 * Prose is CSS only: `@ghostvue/themes` (its `default.css`, or
 * `recipes/prose.css` on the opt-in path) styles the plain HTML below once the
 * article carries `ghost-prose`. Components inside the article, such as the
 * alert, keep their own recipe and only take the article's block spacing.
 */
import { GhostInlineAlert } from '@ghostvue/themes'

const changes = [
  { area: 'Invoices', change: 'Bulk export to CSV', version: '2.4.0' },
  { area: 'Payments', change: 'Retry failed card charges', version: '2.4.0' },
  { area: 'Reports', change: 'Fiscal year start setting', version: '2.4.1' },
] as const
</script>

<template>
  <article class="ghost-prose release-notes-example">
    <h2 id="release-notes-2-4">Ledger 2.4 release notes</h2>
    <p>
      This release adds bulk export, smarter payment retries, and a
      <a href="#release-notes-upgrade">short upgrade path</a> for self-hosted
      teams. Press <kbd>Ctrl</kbd> + <kbd>E</kbd> on any invoice list to open
      the new export dialog.
    </p>

    <h3>Highlights</h3>
    <ul>
      <li>
        Export up to 5,000 invoices at once with <code>ledger export</code>.
      </li>
      <li>
        Failed card charges retry on a schedule:
        <ul>
          <li>after one day,</li>
          <li>after three days, then</li>
          <li>after a week, with an email to the customer.</li>
        </ul>
      </li>
      <li>Reports follow your fiscal year instead of the calendar year.</li>
    </ul>

    <table>
      <caption>
        Changes by area
      </caption>
      <thead>
        <tr>
          <th scope="col">Area</th>
          <th scope="col">Change</th>
          <th scope="col">Version</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in changes" :key="row.change">
          <td>{{ row.area }}</td>
          <td>{{ row.change }}</td>
          <td>{{ row.version }}</td>
        </tr>
      </tbody>
    </table>

    <GhostInlineAlert :heading-level="4" tone="accent" variant="soft">
      <template #title>Self-hosted teams</template>
      <template #message>
        Upgrade the worker before the web app, or retries pause until both run
        2.4.
      </template>
    </GhostInlineAlert>

    <h3 id="release-notes-upgrade">Upgrade</h3>
    <ol>
      <li>Back up the database.</li>
      <li>
        Set <code>LEDGER_EXPORT_LIMIT</code> if you need a limit other than
        5,000.
      </li>
      <li>Restart the worker so scheduled retries start.</li>
    </ol>
    <!-- Long commands scroll on a phone, so the keyboard has to reach them. -->
    <pre
      tabindex="0"
      role="region"
      aria-label="Upgrade commands"
    ><code>docker compose pull ledger
docker compose up -d ledger worker</code></pre>
    <blockquote>
      <p>Retries never charge a card that a customer removed.</p>
    </blockquote>
  </article>
</template>

<style scoped>
/* Line length is the app's layout decision; prose sets no max width. */
.release-notes-example {
  max-inline-size: 70ch;
}
</style>
