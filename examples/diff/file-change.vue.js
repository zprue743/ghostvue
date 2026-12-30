import { ref } from 'vue';
import { GhostButton, GhostDiff } from '@ghostvue/themes';
/*
 * A proposed fix to one file. The app passes the file before and after; the
 * diff shows each change with three unchanged lines around it and counts what
 * it skips. A new file passes an empty `before`, a deleted file an empty
 * `after`.
 */
const before = `import { createHash } from 'node:crypto'

export interface Session {
  id: string
  userId: string
  expiresAt: number
}

const TTL = 60 * 60 * 24 * 30

export function createSession(userId: string): Session {
  const id = createHash('sha1').update(userId).digest('hex')
  return { id, userId, expiresAt: Date.now() + TTL * 1000 }
}

export function isExpired(session: Session): boolean {
  return session.expiresAt < Date.now()
}

export function cookieFor(session: Session): string {
  return [
    \`sid=\${session.id}\`,
    'Path=/',
    'HttpOnly',
    \`Expires=\${new Date(session.expiresAt).toUTCString()}\`,
  ].join('; ')
}
`;
const after = before
    .replace('{ createHash }', '{ randomBytes }')
    .replace("createHash('sha1').update(userId).digest('hex')", "randomBytes(32).toString('hex')")
    .replace("    'HttpOnly',\n", "    'HttpOnly',\n    'Secure',\n    'SameSite=Lax',\n");
const accepted = ref(false);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(accepted, {});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDiff | typeof GhostDiff} */
    GhostDiff;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        before: (__VLS_unwrap(before, {})), after: (__VLS_unwrap(after, {})), title: "src/session.ts",
    }));
    const __VLS_2 = __VLS_1({
        before: (__VLS_unwrap(before, {})),
        after: (__VLS_unwrap(after, {})),
        title: "src/session.ts",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { actions: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", 'aria-pressed': (accepted.value),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            'aria-pressed': (accepted.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.click} */
            onClick: (...[$event]) => {
                void $event;
                return (accepted.value = !accepted.value);
                // @ts-ignore
                [before, after, accepted, accepted, accepted,];
            },
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        (accepted.value ? 'Accepted' : 'Accept');
        // @ts-ignore
        [accepted,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
