import { Comment, Fragment, defineComponent, h, queuePostFlushCb, shallowReactive, shallowRef, watch, } from 'vue';
import GhostPresence from './GhostPresence.vue';
/**
 * What the viewport shows: the visible toasts, and the dismissed ones whose own
 * exit motion still runs. A leaving toast is only a picture. The store let go of
 * it before it was marked here.
 */
export function useToastStack(toasts, restoreFocus) {
    const stack = shallowRef([]);
    const views = new Map();
    let lastKey = 0;
    /** The root element of an entry, unless its slot renders something else. */
    function rootOf(entry) {
        const root = views.get(entry.key)?.$el;
        return root instanceof Element && root.hasAttribute('data-ghost-toast')
            ? root
            : null;
    }
    /** Marks a dismissed toast. Returns whether it can play an exit. */
    function leave(entry) {
        const root = rootOf(entry);
        if (!root)
            return false;
        entry.leaving = true;
        if (root.contains(document.activeElement)) {
            // After the update that makes the toast inert. `onDismiss` can have moved
            // the focus by then.
            queuePostFlushCb(() => {
                const active = document.activeElement;
                if (!active || active === document.body || root.contains(active)) {
                    restoreFocus();
                }
                // Nothing could take it. It still leaves the picture now.
                if (root.contains(document.activeElement)) {
                    ;
                    document.activeElement.blur();
                }
            });
        }
        return true;
    }
    // `sync`: a dismissal and a new toast with the same id in one tick are two
    // toasts, and focus is read before the update can drop it.
    watch(toasts, (records) => {
        const added = new Map(records.map((record) => [record.id, record]));
        const kept = stack.value.filter((entry) => {
            const record = added.get(entry.toast.id);
            if (entry.leaving)
                return !record;
            if (!record)
                return leave(entry);
            added.delete(record.id);
            entry.toast = record;
            return true;
        });
        for (const toast of added.values()) {
            kept.push(shallowReactive({ key: ++lastKey, toast, leaving: false }));
        }
        stack.value = kept;
    }, { flush: 'sync', immediate: true });
    return {
        stack,
        setView: (entry, view) => {
            if (view)
                views.set(entry.key, view);
            else
                views.delete(entry.key);
        },
        remove: (entry) => {
            stack.value = stack.value.filter((candidate) => candidate !== entry);
        },
    };
}
/** The lone root of slot content. A `<slot>` wraps what it renders in a fragment. */
function unwrapRoot(nodes) {
    const roots = nodes.filter((node) => node.type !== Comment);
    const only = roots.length === 1 ? roots[0] : undefined;
    return only?.type === Fragment && Array.isArray(only.children)
        ? unwrapRoot(only.children)
        : nodes;
}
/**
 * One entry of the stack. While it leaves it keeps what the slot rendered last,
 * so the props of the root outlive data that `onDismiss` cleans up.
 */
export const ToastStackItem = /* @__PURE__ */ defineComponent({
    name: 'ToastStackItem',
    props: { leaving: { type: Boolean, required: true } },
    emits: ['gone'],
    slots: Object,
    setup(props, { slots, emit }) {
        let rendered = [];
        return () => h(GhostPresence, {
            present: !props.leaving,
            onExitComplete: () => {
                emit('gone');
            },
        }, () => {
            if (!props.leaving)
                rendered = unwrapRoot(slots.default());
            return rendered;
        });
    },
});
