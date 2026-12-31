<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostVisuallyHidden } from '@ghostvue/vue'
import { GhostAvatar, GhostButton, GhostChatMessage } from '@ghostvue/themes'

/*
 * Days, groups and versions of a reply. Days and groups are worked out from
 * the messages on every render, so a message that comes or goes regroups its
 * neighbors. The chosen version is kept by id, not by position, so other
 * messages and versions do not change what is shown.
 */
interface Version {
  id: number
  text: string
}

interface Message {
  id: number
  author: string
  /** ISO time. Days and times on screen are in UTC. */
  at: string
  /** Oldest first. Most messages have one. */
  versions: Version[]
}

const TEAM = 'Northstar Studio'
const ME = 'You'

const messages = ref<Message[]>([
  {
    id: 3,
    author: TEAM,
    at: '2026-03-02T23:41:00Z',
    versions: [
      { id: 1, text: 'The export finished, but the totals look wrong.' },
    ],
  },
  {
    id: 4,
    author: TEAM,
    at: '2026-03-02T23:43:00Z',
    versions: [{ id: 1, text: 'March is counted twice.' }],
  },
  {
    id: 5,
    author: TEAM,
    at: '2026-03-03T00:02:00Z',
    versions: [{ id: 1, text: 'It happens in the preview too.' }],
  },
  {
    id: 6,
    author: ME,
    at: '2026-03-03T08:15:00Z',
    versions: [{ id: 1, text: 'Can you sum this up for the release notes?' }],
  },
  {
    id: 7,
    author: 'Assistant',
    at: '2026-03-03T08:16:00Z',
    versions: [
      { id: 1, text: 'Totals are wrong.' },
      { id: 2, text: 'Exports count the last month twice.' },
      { id: 3, text: 'Fixed: exports no longer count the last month twice.' },
    ],
  },
])

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
})

/** The version id someone chose, by message id. */
const chosen = ref(new Map<number, number>())

/** Until someone chooses, the newest version is shown. */
function shownIndex(message: Message): number {
  const index = message.versions.findIndex(
    ({ id }) => id === chosen.value.get(message.id),
  )
  return index === -1 ? message.versions.length - 1 : index
}

const days = computed(() => {
  const result: {
    name: string
    items: { message: Message; time: string; continues: boolean }[]
  }[] = []
  for (const message of messages.value) {
    const date = new Date(message.at)
    const name = dayFormat.format(date)
    let day = result.at(-1)
    if (day?.name !== name) {
      day = { name, items: [] }
      result.push(day)
    }
    day.items.push({
      message,
      time: timeFormat.format(date),
      continues: day.items.at(-1)?.message.author === message.author,
    })
  }
  return result
})

/** A new key renders new text, so the same words twice are spoken twice. */
const announcement = ref({ key: 0, text: '' })

function choose(message: Message, index: number): void {
  const version = message.versions[index]
  // The button at either end keeps focus and does nothing.
  if (!version) return
  chosen.value.set(message.id, version.id)
  announcement.value = {
    key: announcement.value.key + 1,
    text: `Version ${String(index + 1)} of ${String(message.versions.length)}`,
  }
}

let nextId = 8

/** Someone who asks for a new version gets to see it. */
function rewrite(message: Message): void {
  message.versions.push({
    id: nextId++,
    text: 'Fixed: the last month is counted once, in exports and previews.',
  })
  choose(message, message.versions.length - 1)
}

/** Shows the next version, or the one before at the end. */
function removeVersion(message: Message): void {
  if (message.versions.length === 1) return
  const index = shownIndex(message)
  message.versions.splice(index, 1)
  choose(message, Math.min(index, message.versions.length - 1))
}

/* The rest stands in for what the server and other people do. */

function loadEarlier(): void {
  messages.value.unshift(
    {
      id: nextId++,
      author: ME,
      at: '2026-03-02T23:30:00Z',
      versions: [{ id: 1, text: 'How is the export going?' }],
    },
    {
      id: nextId++,
      author: TEAM,
      at: '2026-03-02T23:39:00Z',
      versions: [{ id: 1, text: 'Two minutes left.' }],
    },
  )
}

/** A version from elsewhere does not replace a chosen one. */
function receive(): void {
  const reply = messages.value.find(({ id }) => id === 7)
  reply?.versions.push({ id: nextId++, text: 'Fixed: export totals.' })
  messages.value.push({
    id: nextId++,
    author: TEAM,
    at: '2026-03-03T08:20:00Z',
    versions: [{ id: 1, text: 'I added a shorter one.' }],
  })
}

function retract(): void {
  const index = messages.value.findIndex(({ author }) => author === TEAM)
  if (index !== -1) messages.value.splice(index, 1)
}
</script>

<template>
  <div
    class="chat-history"
    style="
      display: grid;
      gap: var(--ghost-space-gap-md);
      max-inline-size: 36rem;
    "
  >
    <p
      class="chat-history__note"
      style="
        font-size: var(--ghost-type-size-sm);
        color: var(--ghost-text-muted);
        margin: 0;
      "
    >
      <bdi>All times are in UTC.</bdi>
    </p>
    <section v-for="day in days" :key="day.name">
      <h2
        class="chat-history__day"
        style="
          font-size: var(--ghost-type-size-sm);
          color: var(--ghost-surface-fg);
          margin: 0 0 var(--ghost-space-gap-sm);
          text-align: center;
        "
      >
        {{ day.name }}
      </h2>
      <ol
        class="chat-history__messages"
        style="display: grid; list-style: none; margin: 0; padding: 0"
        role="list"
      >
        <li
          v-for="{ message, time, continues } in day.items"
          :key="message.id"
          :class="{ 'chat-history__continued': continues }"
        >
          <GhostChatMessage
            :side="message.author === ME ? 'end' : 'start'"
            :aria-label="continues ? `${message.author}, ${time}` : undefined"
          >
            <template #avatar>
              <!-- Reserve one small avatar so the group stays aligned. -->
              <span
                v-if="continues"
                class="chat-history__no-avatar"
                style="
                  display: block;
                  inline-size: var(--ghost-control-size-sm-min);
                "
              />
              <GhostAvatar
                v-else
                :name="message.author"
                size="sm"
                aria-hidden="true"
              />
            </template>
            <template v-if="!continues" #header>
              <span class="chat-history__author">{{ message.author }}</span>
              <time :datetime="message.at">{{ time }}</time>
            </template>
            <bdi>{{ message.versions[shownIndex(message)]?.text }}</bdi>
            <template v-if="message.author === 'Assistant'" #footer>
              <!-- Keep each count with its version controls when the actions wrap. -->
              <div
                class="chat-history__versions"
                style="padding-block-start: var(--ghost-space-inset-2xs)"
              >
                <div>
                  <GhostButton
                    icon-only
                    size="sm"
                    tone="neutral"
                    variant="ghost"
                    aria-label="Previous version"
                    :aria-disabled="
                      shownIndex(message) === 0 ? 'true' : undefined
                    "
                    @click="choose(message, shownIndex(message) - 1)"
                  >
                    <span class="chat-history__arrow" aria-hidden="true"
                      >←</span
                    >
                  </GhostButton>
                  <bdi
                    >{{ shownIndex(message) + 1 }} of
                    {{ message.versions.length }}</bdi
                  >
                  <GhostButton
                    icon-only
                    size="sm"
                    tone="neutral"
                    variant="ghost"
                    aria-label="Next version"
                    :aria-disabled="
                      shownIndex(message) === message.versions.length - 1
                        ? 'true'
                        : undefined
                    "
                    @click="choose(message, shownIndex(message) + 1)"
                  >
                    <span class="chat-history__arrow" aria-hidden="true"
                      >→</span
                    >
                  </GhostButton>
                </div>
                <div>
                  <GhostButton
                    size="sm"
                    tone="neutral"
                    variant="ghost"
                    @click="rewrite(message)"
                  >
                    Try again
                  </GhostButton>
                  <GhostButton
                    size="sm"
                    tone="neutral"
                    variant="ghost"
                    :aria-disabled="
                      message.versions.length === 1 ? 'true' : undefined
                    "
                    @click="removeVersion(message)"
                  >
                    Remove version
                  </GhostButton>
                </div>
              </div>
            </template>
          </GhostChatMessage>
        </li>
      </ol>
    </section>
    <GhostVisuallyHidden role="status">
      <span :key="announcement.key">{{ announcement.text }}</span>
    </GhostVisuallyHidden>
    <div
      class="chat-history__simulate"
      role="group"
      aria-label="Simulate changes"
    >
      <GhostButton size="sm" variant="outline" @click="loadEarlier">
        Load earlier messages
      </GhostButton>
      <GhostButton size="sm" variant="outline" @click="receive">
        Receive a message and a version
      </GhostButton>
      <GhostButton size="sm" variant="outline" @click="retract">
        Take back the first team message
      </GhostButton>
    </div>
  </div>
</template>

<style scoped>
ol > li {
  margin: 0;
}

ol > li + li {
  margin-block-start: var(--ghost-space-gap-md);
}

ol > .chat-history__continued {
  margin-block-start: var(--ghost-space-gap-xs);
}

.chat-history__author {
  color: var(--ghost-surface-fg);
  font-weight: var(--ghost-type-weight-medium);
}

.chat-history__versions,
.chat-history__versions > div,
.chat-history__simulate {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

@media (prefers-reduced-motion: reduce) {
  .chat-history__versions :deep(.ghost-button) {
    transition: none;
  }
}

[dir='rtl'] .chat-history__arrow {
  display: inline-block;
  scale: -1 1;
}
</style>
