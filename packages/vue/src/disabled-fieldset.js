import { onBeforeUnmount, onMounted, readonly, ref } from 'vue';
/**
 * Whether `element` is inside `<fieldset disabled>`, except in that fieldset's
 * first `<legend>`. The browser disables only native form controls there.
 */
export function isInDisabledFieldset(element) {
    let fieldset = element?.closest('fieldset[disabled]');
    while (fieldset) {
        const legend = fieldset.querySelector(':scope > legend');
        if (!legend?.contains(element ?? null))
            return true;
        fieldset = fieldset.parentElement?.closest('fieldset[disabled]');
    }
    return false;
}
/**
 * {@link isInDisabledFieldset} as state, for parts that are not native controls
 * and have to render their own disabled state. False until mount.
 */
export function useDisabledFieldset(getElement) {
    const isDisabled = ref(false);
    let observer;
    onMounted(() => {
        const update = () => {
            isDisabled.value = isInDisabledFieldset(getElement());
        };
        let fieldset = getElement()?.closest('fieldset');
        if (!fieldset)
            return;
        update();
        observer = new MutationObserver(update);
        while (fieldset) {
            observer.observe(fieldset, {
                attributes: true,
                attributeFilter: ['disabled'],
            });
            fieldset = fieldset.parentElement?.closest('fieldset');
        }
    });
    onBeforeUnmount(() => observer?.disconnect());
    return readonly(isDisabled);
}
