import { computed, onUnmounted, useAttrs, watch, type ComputedRef } from 'vue'

/** Which part instance registered each value, per registry. */
const ownersByRegistry = new WeakMap<object, Map<string, symbol>>()

/**
 * Lets a part remove only its own registration from a registry keyed by value.
 *
 * Two instances can hold one value for a moment: a new `key` mounts the
 * replacement before the old part's `onUnmounted` runs, and an index-keyed list
 * hands a value to its neighbor. The part that lets go last must not delete the
 * registration of the part that is still on screen.
 *
 * `registry` identifies the registry: the `register` function works, because
 * each root creates its own.
 */
export function createRegistrationOwner(registry: object): {
  claim: (value: string) => void
  /** Whether this part still held `value`, so its entry should be removed. */
  release: (value: string) => boolean
} {
  const id = Symbol('registration-owner')
  const owners = ownersByRegistry.get(registry) ?? new Map<string, symbol>()
  ownersByRegistry.set(registry, owners)
  return {
    claim(value) {
      owners.set(value, id)
    },
    release: (value) => owners.get(value) === id && owners.delete(value),
  }
}

interface ContentIdContext {
  readonly defaultContentId: { readonly value: string }
  setContentId: (id: string | null) => void
}

/**
 * The id of a content part: the consumer's `id`, or the root's default. While
 * `isActive`, a consumer id is registered, so the trigger can point at it.
 */
export function useContentPartId(
  context: ContentIdContext,
  isActive: () => boolean,
): ComputedRef<string> {
  const attrs = useAttrs()
  const contentId = computed(() => {
    const custom = attrs['id']
    return typeof custom === 'string' && custom.length > 0
      ? custom
      : context.defaultContentId.value
  })

  const owner = createRegistrationOwner(context)
  owner.claim('content')

  watch(
    [isActive, contentId],
    ([active, id]) => {
      context.setContentId(
        active && id !== context.defaultContentId.value ? id : null,
      )
    },
    { immediate: true },
  )

  onUnmounted(() => {
    // A replacement part may already have registered.
    if (owner.release('content')) {
      context.setContentId(null)
    }
  })

  return contentId
}
