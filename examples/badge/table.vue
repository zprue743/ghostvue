<script setup lang="ts">
import { GhostBadge } from '@ghostvue/themes'
</script>

<template>
  <div>
    <p>
      <GhostBadge>Status: Open</GhostBadge>
      <GhostBadge tone="accent">Priority: High</GhostBadge>
    </p>
    <table>
      <caption>
        Invoices
      </caption>
      <thead>
        <tr>
          <th scope="col">Customer</th>
          <th scope="col">Status</th>
          <th scope="col">Line items</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Northstar Studio</td>
          <td><GhostBadge tone="success">Paid</GhostBadge></td>
          <td><GhostBadge variant="outline">12</GhostBadge></td>
        </tr>
        <tr>
          <td>Fieldwork Labs</td>
          <td><GhostBadge tone="danger">Past due</GhostBadge></td>
          <td><GhostBadge variant="outline">3</GhostBadge></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
