import { computed, shallowRef, toValue, watch, } from 'vue';
import { useConfigField } from './ghost-config-provider';
function explicitDirection(value) {
    return value === 'ltr' || value === 'rtl' ? value : undefined;
}
/**
 * The one direction rule for horizontal arrow keys: an explicit `ltr` / `rtl`
 * wins, otherwise the element's computed CSS `direction`. Reading the computed
 * value (not the `dir` attribute) keeps keys in step with what is rendered for
 * CSS-only RTL, `dir="auto"`, and nested regions.
 *
 * Call it when the key is pressed, not during setup. Without an element, which
 * includes server rendering, it returns `ltr` and touches no globals.
 */
export function resolveTextDirection(element, explicit) {
    const requested = explicitDirection(explicit);
    if (requested || !element) {
        return requested ?? 'ltr';
    }
    // An element outside the document (a component test mounted without
    // `attachTo`) has an empty computed style, so only attributes are left.
    return (explicitDirection(getComputedStyle(element).direction) ??
        explicitDirection(element.closest('[dir]')?.getAttribute('dir')) ??
        'ltr');
}
/**
 * {@link resolveTextDirection} for composites that also render from direction.
 *
 * `dir` is re-read once the root is mounted or replaced, and when a `dir` attribute
 * changes on the root or an ancestor. No event reports a stylesheet, class, or
 * `dir="auto"` text change, so key and pointer handlers call `read()`, which
 * updates `dir` too: what is rendered can lag behind such a change, but never
 * disagrees with the input just handled.
 */
export function useTextDirection(root, explicit, 
/** Another inherited attribute to read at the same times, with one observer. */
also) {
    const inherited = shallowRef();
    const configured = useConfigField('dir');
    const dir = computed(() => explicitDirection(toValue(explicit)) ??
        inherited.value ??
        explicitDirection(configured.value) ??
        'ltr');
    function read() {
        inherited.value = resolveTextDirection(toValue(root));
        return dir.value;
    }
    watch(() => toValue(root), (element, _previous, onCleanup) => {
        if (!element) {
            return;
        }
        const readAll = () => {
            read();
            also?.read();
        };
        readAll();
        if (typeof MutationObserver !== 'function') {
            return;
        }
        const observer = new MutationObserver(readAll);
        const observed = new Set([element.ownerDocument.documentElement]);
        for (let current = element; current; current = current.parentElement) {
            observed.add(current);
        }
        for (const target of observed) {
            observer.observe(target, {
                attributeFilter: also ? ['dir', also.attribute] : ['dir'],
            });
        }
        onCleanup(() => {
            observer.disconnect();
        });
    }, { immediate: true, flush: 'post' });
    return { dir, read };
}
