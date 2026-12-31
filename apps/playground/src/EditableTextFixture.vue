<script setup lang="ts">
/**
 * Test-only fixture for `/editable-text.html`: the themed editable in text of
 * different sizes, inside hosts that size to their content, each with an
 * element below that must not move.
 */
import { GhostEditable } from '@ghostvue/themes'

const sizes = ['sm', 'md', 'lg'] as const
</script>

<template>
  <div class="ghost-theme">
    <h1>Editable text fixture</h1>
    <div v-for="size in sizes" :key="size">
      <section :aria-label="`h1 ${size}`" class="grid">
        <h1>
          <GhostEditable :size="size" label="Title" default-value="Plan" />
        </h1>
        <p>Below</p>
      </section>
      <section :aria-label="`h2 ${size}`" class="grid">
        <h2>
          <GhostEditable :size="size" label="Title" default-value="Plan" />
        </h2>
        <p>Below</p>
      </section>
      <section :aria-label="`cell ${size}`">
        <table>
          <tbody>
            <tr>
              <td>
                <GhostEditable
                  :size="size"
                  label="Title"
                  default-value="Plan"
                />
              </td>
            </tr>
          </tbody>
        </table>
        <p>Below</p>
      </section>
    </div>
    <section aria-label="squeezed">
      <table>
        <tbody>
          <tr>
            <td><GhostEditable label="Title" default-value="Plan" /></td>
            <td>
              A long text takes all the width that the other column leaves to
              it. A long text takes all the width that the other column leaves
              to it.
            </td>
          </tr>
        </tbody>
      </table>
    </section>
    <section aria-label="wrapped" class="narrow">
      <h1>
        <GhostEditable commit-on="action" label="Title" default-value="Plan" />
      </h1>
    </section>
    <section aria-label="refused" class="grid">
      <h2>
        <GhostEditable
          label="Title"
          default-value="Plan"
          :validate="() => 'Enter another title.'"
        />
      </h2>
      <p>Below</p>
    </section>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  gap: 8px;
}

.narrow {
  inline-size: 200px;
}

section :is(h1, h2, p) {
  margin: 0;
}

section h1 {
  font:
    800 36px/1.2 Georgia,
    serif;
  letter-spacing: 1px;
}

section h2 {
  font-size: 24px;
  line-height: 1.5;
}

td {
  font-size: 14px;
}
</style>
