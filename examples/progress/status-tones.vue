<script setup lang="ts">
import { GhostProgress } from '@ghostvue/themes'
</script>

<template>
  <section class="sync-jobs" aria-labelledby="sync-jobs-title">
    <h2 id="sync-jobs-title" class="sync-jobs__title">Sync jobs</h2>

    <!--
      Tone is color only. Each bar also says its status in text, through its
      value text, its accessible name, or visible copy linked with
      aria-describedby. A name such as "Syncing files" alone is not enough.
    -->
    <ul class="sync-jobs__list">
      <li class="sync-jobs__job">
        <div class="sync-jobs__head">
          <span>Nightly backup</span>
          <span class="sync-jobs__status">72%, on track</span>
        </div>
        <GhostProgress
          label="Nightly backup"
          tone="success"
          :value="72"
          value-text="72%, on track"
        />
      </li>

      <li class="sync-jobs__job">
        <div class="sync-jobs__head">
          <span id="sync-jobs-checksums">Verifying checksums</span>
          <span id="sync-jobs-checksums-status" class="sync-jobs__status">
            Healthy, no mismatches so far
          </span>
        </div>
        <GhostProgress
          aria-labelledby="sync-jobs-checksums"
          aria-describedby="sync-jobs-checksums-status"
          tone="success"
        />
      </li>

      <li class="sync-jobs__job">
        <div class="sync-jobs__head">
          <span id="sync-jobs-files">Syncing files</span>
          <span id="sync-jobs-files-status" class="sync-jobs__status">
            Behind schedule, 1,240 of 3,100 files
          </span>
        </div>
        <GhostProgress
          aria-labelledby="sync-jobs-files"
          aria-describedby="sync-jobs-files-status"
          tone="warning"
          :value="1240"
          :max="3100"
          value-text="1,240 of 3,100 files"
        />
      </li>

      <li class="sync-jobs__job">
        <div class="sync-jobs__head">
          <span>Reconnecting to storage</span>
          <span class="sync-jobs__status">Retrying, attempt 3 of 5</span>
        </div>
        <GhostProgress
          label="Reconnecting to storage, retrying"
          tone="warning"
        />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.sync-jobs {
  display: grid;
  gap: var(--ghost-space-stack-md);
  inline-size: min(100%, 28rem);
}

.sync-jobs__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.sync-jobs__list {
  display: grid;
  gap: var(--ghost-space-stack-md);
  list-style: none;
  margin: 0;
  padding: 0;
}

.sync-jobs__job {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.sync-jobs__head {
  color: var(--ghost-text-default);
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
  line-height: var(--ghost-type-line-snug);
}

.sync-jobs__status {
  color: var(--ghost-text-muted);
}
</style>
