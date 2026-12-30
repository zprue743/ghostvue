/**
 * Whether the nearest containing portal has no move pending, its own or from a
 * portal around it. Nested portals wait for this to stack above it. Internal.
 */
export const ghostPortalSettledKey = Symbol('ghostPortalSettled');
export const ghostPortalRaiseKey = Symbol('ghostPortalRaise');
