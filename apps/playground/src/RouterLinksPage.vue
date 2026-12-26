<script setup lang="ts">
import { computed } from 'vue'
import {
  GhostBreadcrumb,
  GhostBreadcrumbEllipsis,
  GhostBreadcrumbItem,
  GhostBreadcrumbLink,
  GhostBreadcrumbList,
  GhostBreadcrumbPage,
  GhostPagination,
} from '@ghostvue/themes'
import { useRoute } from 'vue-router'

const { native = false } = defineProps<{ native?: boolean }>()

const route = useRoute()

const page = computed(() =>
  Number(
    (native
      ? new URLSearchParams(window.location.search).get('page')
      : route.query['page']) ?? 1,
  ),
)

function getPageHref(target: number): string {
  return `${native ? '?native&' : '/reports?'}page=${String(target)}`
}

function getFolderHref(path: string): string {
  return native ? `?native&folder=${path.slice(1)}` : path
}
</script>

<template>
  <GhostBreadcrumb>
    <GhostBreadcrumbList>
      <GhostBreadcrumbItem>
        <GhostBreadcrumbEllipsis label="Parent pages">
          <GhostBreadcrumbLink :href="getFolderHref('/home')">
            Home
          </GhostBreadcrumbLink>
          <GhostBreadcrumbLink :href="getFolderHref('/reports')">
            Reports
          </GhostBreadcrumbLink>
        </GhostBreadcrumbEllipsis>
      </GhostBreadcrumbItem>
      <GhostBreadcrumbItem>
        <GhostBreadcrumbPage>Page {{ page }}</GhostBreadcrumbPage>
      </GhostBreadcrumbItem>
    </GhostBreadcrumbList>
  </GhostBreadcrumb>
  <h1>Reports, page {{ page }}</h1>
  <GhostPagination
    :model-value="page"
    :page-count="12"
    :get-page-href="getPageHref"
    aria-label="Report pages"
  />
</template>
