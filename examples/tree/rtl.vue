<script setup lang="ts">
import {
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <!-- In RTL, ArrowLeft expands or enters a branch and ArrowRight collapses or returns to the parent. -->
  <div dir="rtl">
    <GhostTree aria-label="Documents" dir="rtl">
      <GhostTreeItem value="reports">
        <template #default="{ expanded }">
          <GhostTreeTrigger>
            <span aria-hidden="true">{{ expanded ? '▾' : '◂' }} </span>Reports
          </GhostTreeTrigger>
          <GhostTreeGroup>
            <GhostTreeItem value="q1">
              <GhostTreeTrigger>First quarter</GhostTreeTrigger>
            </GhostTreeItem>
            <GhostTreeItem value="q2">
              <GhostTreeTrigger>Second quarter</GhostTreeTrigger>
            </GhostTreeItem>
          </GhostTreeGroup>
        </template>
      </GhostTreeItem>
      <GhostTreeItem value="invoices">
        <GhostTreeTrigger>Invoices</GhostTreeTrigger>
      </GhostTreeItem>
    </GhostTree>
  </div>
</template>
