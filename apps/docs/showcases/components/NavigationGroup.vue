<script setup lang="ts">
import AccordionThemed from '../../../../examples/accordion/themed.vue'
import BreadcrumbCollapsed from '../../../../examples/breadcrumb/collapsed.vue'
import CollapsibleThemed from '../../../../examples/collapsible/themed.vue'
import NavigationMenuSiteHeader from '../../../../examples/navigation-menu/site-header.vue'
import NavigationShellThemed from '../../../../examples/navigation-shell/themed.vue'
import PaginationPageSize from '../../../../examples/pagination/page-size.vue'
import ScrollSpyThemed from '../../../../examples/scroll-spy/themed.vue'
import StepperStatusOnly from '../../../../examples/stepper/status-only.vue'
import TabsSize from '../../../../examples/tabs/size.vue'
import TabsThemed from '../../../../examples/tabs/themed.vue'

import GallerySpecimen from './GallerySpecimen.vue'
</script>

<template>
  <GallerySpecimen title="Tabs">
    <TabsThemed />
    <TabsSize />
  </GallerySpecimen>
  <GallerySpecimen title="Breadcrumb">
    <BreadcrumbCollapsed />
  </GallerySpecimen>
  <GallerySpecimen title="Pagination">
    <PaginationPageSize />
  </GallerySpecimen>
  <GallerySpecimen title="Stepper">
    <StepperStatusOnly />
  </GallerySpecimen>
  <GallerySpecimen title="Accordion">
    <AccordionThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Collapsible">
    <CollapsibleThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Navigation menu" wide>
    <NavigationMenuSiteHeader />
  </GallerySpecimen>
  <GallerySpecimen title="Navigation shell" wide>
    <NavigationShellThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Scroll spy" wide>
    <ScrollSpyThemed />
  </GallerySpecimen>
</template>
