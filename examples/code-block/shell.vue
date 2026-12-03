<script setup lang="ts">
import { GhostCodeBlock } from '@ghostvue/themes'

/*
 * The block shows `$` prompts so readers can tell commands from output, but
 * Copy writes `copyText`, which leaves them out. The prompts are also
 * `user-select: none`, so a manual selection skips them too. The copy slot
 * adds an icon in front of the constant "Copy" text; the button keeps its
 * accessible name, "Copy Terminal".
 */
const commands = ['pnpm add @ghostvue/vue @ghostvue/themes', 'pnpm dev']

const code = commands.map((command) => `$ ${command}`).join('\n')
const copyText = commands.join('\n')
</script>

<template>
  <div class="shell-sample">
    <GhostCodeBlock
      :code="code"
      :copy-text="copyText"
      title="Terminal"
      language="sh"
      ><template v-for="(command, index) in commands" :key="command"
        ><span class="shell-sample__prompt" aria-hidden="true">$ </span
        >{{ command }}{{ index < commands.length - 1 ? '\n' : '' }}</template
      ><template #copy
        ><svg
          class="shell-sample__icon"
          viewBox="0 0 16 16"
          aria-hidden="true"
          focusable="false"
        >
          <rect x="5" y="5" width="8" height="9" rx="1.5" />
          <path d="M3 10.5V3.5A1.5 1.5 0 0 1 4.5 2h6" /></svg
        >Copy</template
      ></GhostCodeBlock
    >
  </div>
</template>

<style scoped>
.shell-sample {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.shell-sample__prompt {
  color: var(--ghost-text-muted);
  user-select: none;
}

.shell-sample__icon {
  block-size: 1em;
  fill: none;
  inline-size: 1em;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-width: 1.5;
}
</style>
