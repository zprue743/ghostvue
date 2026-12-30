<script setup lang="ts">
import AlertDialogDeleteWorkspace from '../../../../examples/alert-dialog/delete-workspace.vue'
import DialogThemed from '../../../../examples/dialog/themed.vue'
import DrawerThemed from '../../../../examples/drawer/themed.vue'
import HoverCardThemed from '../../../../examples/hover-card/themed.vue'
import PopoverThemed from '../../../../examples/popover/themed.vue'
import ToastStatusTones from '../../../../examples/toast/status-tones.vue'
import TooltipThemed from '../../../../examples/tooltip/themed.vue'
import TourFirstVisit from '../../../../examples/tour/first-visit.vue'

import GallerySpecimen from './GallerySpecimen.vue'
</script>

<template>
  <GallerySpecimen title="Dialog">
    <DialogThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Alert dialog">
    <AlertDialogDeleteWorkspace />
  </GallerySpecimen>
  <GallerySpecimen title="Drawer">
    <DrawerThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Popover">
    <PopoverThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Tooltip">
    <TooltipThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Hover card">
    <HoverCardThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Toast">
    <ToastStatusTones />
  </GallerySpecimen>
  <GallerySpecimen title="Tour">
    <TourFirstVisit />
  </GallerySpecimen>
</template>
