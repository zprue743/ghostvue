<script setup lang="ts">
import AvatarGroupProjectMembers from '../../../../examples/avatar-group/project-members.vue'
import AvatarPresence from '../../../../examples/avatar/presence.vue'
import CardSurfaces from '../../../../examples/card/surfaces.vue'
import CarouselPhotos from '../../../../examples/carousel/photos.vue'
import EmptyStateThemed from '../../../../examples/empty-state/themed.vue'
import IconSizes from '../../../../examples/icon/sizes.vue'
import InlineAlertStatusTones from '../../../../examples/inline-alert/status-tones.vue'
import InteractiveSurfaceBasic from '../../../../examples/interactive-surface/basic.vue'
import MeterBatteryLevels from '../../../../examples/meter/battery-levels.vue'
import ProgressRing from '../../../../examples/progress/ring.vue'
import ProgressStatusTones from '../../../../examples/progress/status-tones.vue'
import ProseReleaseNotes from '../../../../examples/prose/release-notes.vue'
import ScrollAreaThemed from '../../../../examples/scroll-area/themed.vue'
import SeparatorThemed from '../../../../examples/separator/themed.vue'
import SkeletonThemed from '../../../../examples/skeleton/themed.vue'
import SpinnerThemed from '../../../../examples/spinner/themed.vue'
import SplitterNested from '../../../../examples/splitter/nested.vue'
import TagTones from '../../../../examples/tag/tones.vue'

import GallerySpecimen from './GallerySpecimen.vue'
import BadgeStates from './states/BadgeStates.vue'
</script>

<template>
  <GallerySpecimen title="Badge">
    <BadgeStates />
  </GallerySpecimen>
  <GallerySpecimen title="Tag">
    <TagTones />
  </GallerySpecimen>
  <GallerySpecimen title="Inline alert">
    <InlineAlertStatusTones />
  </GallerySpecimen>
  <GallerySpecimen title="Empty state">
    <EmptyStateThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Progress">
    <ProgressStatusTones />
    <ProgressRing />
  </GallerySpecimen>
  <GallerySpecimen title="Meter">
    <MeterBatteryLevels />
  </GallerySpecimen>
  <GallerySpecimen title="Spinner">
    <SpinnerThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Skeleton">
    <SkeletonThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Avatar">
    <AvatarPresence />
  </GallerySpecimen>
  <GallerySpecimen title="Avatar group">
    <AvatarGroupProjectMembers />
  </GallerySpecimen>
  <GallerySpecimen title="Icon">
    <IconSizes />
  </GallerySpecimen>
  <GallerySpecimen title="Separator">
    <SeparatorThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Card">
    <CardSurfaces />
  </GallerySpecimen>
  <GallerySpecimen title="Interactive surface">
    <InteractiveSurfaceBasic />
  </GallerySpecimen>
  <GallerySpecimen title="Scroll area">
    <ScrollAreaThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Splitter">
    <SplitterNested />
  </GallerySpecimen>
  <GallerySpecimen title="Prose">
    <ProseReleaseNotes />
  </GallerySpecimen>
  <GallerySpecimen title="Carousel">
    <CarouselPhotos />
  </GallerySpecimen>
</template>
