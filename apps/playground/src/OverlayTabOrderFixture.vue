<script setup lang="ts">
/**
 * Test-only fixture for `/overlay-tab-order.html`: each row is a stop before
 * a trigger, the trigger, and a stop after it, so the e2e specs can check that
 * popover and hover card content takes the place right after its trigger in
 * the Tab order whether it is portaled or inline.
 */
import {
  GhostHoverCard,
  GhostHoverCardContent,
  GhostHoverCardTrigger,
  GhostPopover,
  GhostPopoverClose,
  GhostPopoverContent,
  GhostPopoverTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <h1>Overlay Tab order fixture</h1>

  <section aria-label="Portaled popover">
    <button type="button">Before portaled popover</button>
    <GhostPopover>
      <GhostPopoverTrigger>Portaled popover</GhostPopoverTrigger>
      <GhostPopoverContent
        class="tab-order-surface"
        data-testid="portaled-content"
        placement="right"
        :offset="8"
      >
        <label>
          Portaled note
          <input type="text" />
        </label>
        <GhostPopoverClose>Close portaled</GhostPopoverClose>
      </GhostPopoverContent>
    </GhostPopover>
    <button type="button">After portaled popover</button>
  </section>

  <!-- A trigger inside a widget that manages focus itself, such as a grid. -->
  <section aria-label="Roving popover">
    <button type="button">Before roving popover</button>
    <GhostPopover>
      <GhostPopoverTrigger tabindex="-1">Roving popover</GhostPopoverTrigger>
      <GhostPopoverContent
        class="tab-order-surface"
        data-testid="roving-content"
        placement="right"
        :offset="8"
      >
        <GhostPopoverClose>Close roving</GhostPopoverClose>
      </GhostPopoverContent>
    </GhostPopover>
    <button type="button">After roving popover</button>
  </section>

  <section aria-label="Inline popover">
    <button type="button">Before inline popover</button>
    <GhostPopover>
      <GhostPopoverTrigger>Inline popover</GhostPopoverTrigger>
      <GhostPopoverContent
        class="tab-order-surface"
        data-testid="inline-content"
        placement="right"
        :offset="8"
        :portal="false"
      >
        <label>
          Inline note
          <input type="text" />
        </label>
        <GhostPopoverClose>Close inline</GhostPopoverClose>
      </GhostPopoverContent>
    </GhostPopover>
    <button type="button">After inline popover</button>
  </section>

  <section aria-label="Popovers without stops">
    <button type="button">Before empty popover</button>
    <GhostPopover>
      <GhostPopoverTrigger>Empty portaled popover</GhostPopoverTrigger>
      <GhostPopoverContent
        class="tab-order-surface"
        data-testid="empty-content"
        placement="right"
        :offset="8"
      >
        Read-only details.
      </GhostPopoverContent>
    </GhostPopover>
    <button type="button">After empty popover</button>
    <GhostPopover>
      <GhostPopoverTrigger>Empty inline popover</GhostPopoverTrigger>
      <GhostPopoverContent
        class="tab-order-surface"
        data-testid="empty-inline-content"
        placement="right"
        :offset="8"
        :portal="false"
      >
        Inline read-only details.
      </GhostPopoverContent>
    </GhostPopover>
    <button type="button">After empty inline popover</button>
  </section>

  <section aria-label="Radio group popover">
    <button type="button">Before radio popover</button>
    <GhostPopover>
      <GhostPopoverTrigger>Radio popover</GhostPopoverTrigger>
      <GhostPopoverContent
        class="tab-order-surface"
        data-testid="radio-content"
        placement="right"
        :offset="8"
      >
        <GhostPopoverClose>Close radio</GhostPopoverClose>
        <fieldset>
          <legend>Density</legend>
          <label><input type="radio" name="tab-order-density" /> Compact</label>
          <label><input type="radio" name="tab-order-density" /> Cozy</label>
          <label>
            <input type="radio" name="tab-order-density" /> Spacious
          </label>
        </fieldset>
      </GhostPopoverContent>
    </GhostPopover>
    <button type="button">After radio popover</button>
  </section>

  <section aria-label="Nested popovers">
    <button type="button">Before nested popover</button>
    <GhostPopover>
      <GhostPopoverTrigger>Outer popover</GhostPopoverTrigger>
      <GhostPopoverContent
        class="tab-order-surface"
        data-testid="outer-content"
        placement="right"
        :offset="8"
      >
        <GhostPopoverClose>Close outer</GhostPopoverClose>
        <!-- The inner trigger is the outer content's last stop on purpose. -->
        <GhostPopover>
          <GhostPopoverTrigger>Inner popover</GhostPopoverTrigger>
          <GhostPopoverContent
            class="tab-order-surface"
            data-testid="inner-content"
            placement="bottom-start"
            :offset="8"
          >
            <button type="button">Inner action</button>
            <GhostPopoverClose>Close inner</GhostPopoverClose>
          </GhostPopoverContent>
        </GhostPopover>
      </GhostPopoverContent>
    </GhostPopover>
    <button type="button">After nested popover</button>
  </section>

  <section aria-label="Default open popover" class="tab-order-default-open">
    <button type="button">Before default open popover</button>
    <GhostPopover default-open>
      <GhostPopoverTrigger>Default open popover</GhostPopoverTrigger>
      <GhostPopoverContent
        class="tab-order-surface"
        data-testid="default-open-content"
        placement="right"
        :offset="8"
      >
        <button type="button">Default open action</button>
        <GhostPopoverClose>Close default open</GhostPopoverClose>
      </GhostPopoverContent>
    </GhostPopover>
    <button type="button">After default open popover</button>
  </section>

  <section aria-label="Portaled hover card">
    <button type="button">Before hover card</button>
    <GhostHoverCard :open-delay="300" :close-delay="200">
      <GhostHoverCardTrigger>Hover card profile</GhostHoverCardTrigger>
      <GhostHoverCardContent
        class="tab-order-surface"
        data-testid="hover-content"
        placement="right"
        :offset="8"
      >
        <a href="#profile">View profile</a>
        <a href="#follow">Follow</a>
      </GhostHoverCardContent>
    </GhostHoverCard>
    <button type="button">After hover card</button>
  </section>

  <section aria-label="Inline hover card">
    <button type="button">Before inline hover card</button>
    <GhostHoverCard :open-delay="300" :close-delay="200">
      <GhostHoverCardTrigger>Inline hover card profile</GhostHoverCardTrigger>
      <GhostHoverCardContent
        class="tab-order-surface"
        data-testid="hover-inline-content"
        placement="right"
        :offset="8"
        :portal="false"
      >
        <a href="#inline-profile">View inline profile</a>
        <a href="#inline-follow">Follow inline</a>
      </GhostHoverCardContent>
    </GhostHoverCard>
    <button type="button">After inline hover card</button>
  </section>

  <section aria-label="Hover card without stops">
    <button type="button">Before empty hover card</button>
    <GhostHoverCard :open-delay="300" :close-delay="200">
      <GhostHoverCardTrigger>Empty hover card</GhostHoverCardTrigger>
      <GhostHoverCardContent
        class="tab-order-surface"
        data-testid="hover-empty-content"
        placement="right"
        :offset="8"
      >
        Status: away.
      </GhostHoverCardContent>
    </GhostHoverCard>
    <button type="button">After empty hover card</button>
  </section>

  <!-- Last on the page so its next stop starts below the first viewport. -->
  <section aria-label="Off-screen next stop" class="tab-order-offscreen">
    <GhostPopover>
      <GhostPopoverTrigger>Off-screen popover</GhostPopoverTrigger>
      <GhostPopoverContent
        class="tab-order-surface"
        data-testid="offscreen-content"
        placement="right"
        :offset="8"
      >
        <GhostPopoverClose>Close off-screen</GhostPopoverClose>
      </GhostPopoverContent>
    </GhostPopover>
    <div class="tab-order-spacer" />
    <button type="button">Far below</button>
  </section>
</template>

<style>
section {
  align-items: center;
  display: flex;
  gap: 0.75rem;
  margin-block: 1rem;
}

.tab-order-default-open {
  min-block-size: 6rem;
}

.tab-order-offscreen {
  align-items: flex-start;
  flex-direction: column;
}

.tab-order-spacer {
  block-size: 200vh;
}

.tab-order-surface {
  background: #ffffff;
  border: 1px solid #767676;
  color: #111111;
  display: grid;
  gap: 0.5rem;
  padding: 0.75rem;
  z-index: 10;
}
</style>
