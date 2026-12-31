<script setup lang="ts">
import { GhostInteractiveSurface } from '@ghostvue/themes'
</script>

<template>
  <div class="surface-collection">
    <GhostInteractiveSurface
      class="pass foil"
      :effects="['holographic', 'tilt']"
    >
      <svg class="orbits" viewBox="0 0 160 160" fill="none" aria-hidden="true">
        <ellipse
          v-for="i in 14"
          :key="i"
          cx="80"
          cy="80"
          rx="72"
          ry="32"
          :transform="`rotate(${i * 9} 80 80)`"
          stroke="currentColor"
        />
      </svg>
      <span>Orbital / 07</span>
      <strong>All access</strong>
      <small>Holographic + Tilt</small>
    </GhostInteractiveSurface>
    <GhostInteractiveSurface
      class="pass studio"
      :effects="['magnetic', 'edge-light']"
    >
      <svg class="layers" viewBox="0 0 160 160" aria-hidden="true">
        <path
          v-for="i in 5"
          :key="i"
          :transform="`translate(0 ${60 - i * 12})`"
          d="M12 54 80 16 148 54 80 92Z"
          fill="#113d3c"
          stroke="currentColor"
          stroke-width="2"
        />
      </svg>
      <span>Studio / Monthly</span>
      <strong>$24</strong>
      <small>Magnetic + Edge Light</small>
    </GhostInteractiveSurface>
    <GhostInteractiveSurface class="pass core" :effects="['x-ray']">
      <template #reveal><div class="cutaway" /></template>
      <span>Study / 03</span>
      <strong>Core sample</strong>
      <small>X-Ray</small>
    </GhostInteractiveSurface>
    <!-- The scene is the picture of this card, so it does not wait for a pointer. -->
    <GhostInteractiveSurface
      class="pass atlas"
      :effects="['deep-space']"
      rest="visible"
    >
      <template #background>
        <div class="sky"><div class="planet" /></div>
      </template>
      <template #foreground><div class="ridge" /></template>
      <span>Atlas / 12</span>
      <strong>Kepler</strong>
      <small>Deep Space</small>
    </GhostInteractiveSurface>
  </div>
</template>

<style scoped>
.surface-collection {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(15rem, 100%), 1fr));
  gap: 1rem;
}
/* The wrapper forwards the class to its inner host. */
.surface-collection :deep(.pass) {
  display: grid;
  align-content: end;
  gap: 0.35rem;
  padding: 1.25rem;
  min-block-size: 12rem;
  border-radius: 1rem;
  background:
    radial-gradient(ellipse at 90% 10%, #394971, transparent 70%), #10182f;
  color: #f7f9ff;
  text-shadow: 0 1px 4px #091122;
}
.surface-collection :deep(.foil) {
  background:
    radial-gradient(ellipse at 85% 42%, #82559e, transparent 62%),
    linear-gradient(145deg, #243f77, #16172e);
}
.orbits,
.layers {
  position: absolute;
  width: min(48%, 10rem);
  inset-inline-end: 3%;
  top: 10%;
  color: #f6d6ff;
  pointer-events: none;
}
.surface-collection :deep(.studio) {
  background: linear-gradient(138deg, #0d2229 32%, #155250);
}
.layers {
  color: #85f7ce;
}
.surface-collection :deep(.core) {
  background:
    radial-gradient(ellipse at 78% 15%, #1e4774, transparent 70%), #091a32;
}
/* Paint the shell below the lens so the reveal aligns with it. */
.surface-collection :deep(.core)::before {
  content: '';
  z-index: -3;
  background:
    radial-gradient(circle at 68% 74%, #07132a 6%, transparent 66%),
    linear-gradient(138deg, #c8ffff, #399ae4 35%, #30215a);
  box-shadow: inset 1px 2px 3px #c4ffff;
}
.surface-collection :deep(.atlas) {
  background: #10142c;
}
.sky,
.sky::before {
  position: absolute;
  inset: 0;
}
.sky {
  direction: ltr;
  background:
    radial-gradient(ellipse at 88% 45%, #dc758b, transparent 27%),
    radial-gradient(ellipse at 74% 38%, #7847bd, transparent 58%);
}
/* The planet stays opposite the text. */
[dir='rtl'] .sky,
[dir='rtl'] .ridge {
  scale: -1 1;
}
/* No stars behind the text. It is always over the scene and has to stay readable. */
.sky::before {
  content: '';
  background:
    radial-gradient(circle, #fff9 0.6px, transparent 1px) 0 0 / 31px 41px,
    radial-gradient(circle, #fff9 0.7px, transparent 1px) 7px 11px / 69px 59px;
  mask-image: linear-gradient(to right, transparent 45%, #000 65%);
}
.pass > span:not([data-part]) {
  position: absolute;
  top: 1.2rem;
  inset-inline-start: 1.25rem;
  font: 500 0.75rem monospace;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.pass > strong {
  font-size: 1.6rem;
  line-height: 1.15;
}
.surface-collection :deep(.core)::before,
.cutaway,
.planet {
  position: absolute;
  width: min(43%, 9rem);
  aspect-ratio: 1;
  inset-inline-end: 5%;
  top: 14%;
  border-radius: 50%;
}
.cutaway {
  background:
    repeating-radial-gradient(circle, #80ecff 0 1px, transparent 1px 11px),
    repeating-conic-gradient(#80ecff 0 1deg, transparent 1deg 20deg), #143d6a;
}
.planet {
  background:
    radial-gradient(circle at 74% 80%, #171938 15%, transparent 70%),
    repeating-linear-gradient(
      160deg,
      transparent 0 6px,
      #ffc49642 8px,
      transparent 13px
    ),
    linear-gradient(140deg, #ffdfb3, #db6377 38%, #512e6f);
}
.ridge {
  position: absolute;
  inset: 0;
  background: linear-gradient(#df827a, #432854 68%, #131731);
  clip-path: polygon(
    0 74%,
    28% 52%,
    42% 69%,
    66% 37%,
    79% 56%,
    100% 41%,
    100% 100%,
    0 100%
  );
}
</style>
