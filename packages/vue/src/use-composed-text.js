import { nextTick, shallowRef } from 'vue';
/**
 * Keeps a text field and its model in step without disturbing an input method.
 *
 * Writing to the field while an input method composes breaks the composition,
 * so the field renders `composedText` in that time and shows the model once the
 * composition ends. The model still gets every `input` event.
 */
export function useComposedText({ isField, model, onText, onRestore, skipDetached = false, }) {
    const composedText = shallowRef(null);
    let isComposing = false;
    function cancel() {
        isComposing = false;
        composedText.value = null;
    }
    /**
     * Shows the model again if the parent changed or ignored a write.
     *
     * Controlled writes do not update local state, so the prop is still stale
     * here, and restoring it at once would jump the caret to the end. After the
     * flush: parent followed → values match, skip; parent ignored → restore the
     * prop and keep the selection.
     */
    function reconcileAfterFlush(field) {
        void nextTick(() => {
            if (isComposing)
                return;
            if (field.value !== model() && !(skipDetached && !field.isConnected)) {
                const { selectionStart, selectionEnd } = field;
                field.value = model();
                if (selectionStart != null && selectionEnd != null) {
                    const max = field.value.length;
                    field.setSelectionRange(Math.min(selectionStart, max), Math.min(selectionEnd, max));
                }
                onRestore?.(field);
            }
            // Last, so the render that follows finds the model in the field already.
            composedText.value = null;
        });
    }
    function onInput(event) {
        const field = event.target;
        if (!isField(field))
            return;
        if (composedText.value !== null)
            composedText.value = field.value;
        if (onText(field))
            reconcileAfterFlush(field);
    }
    function onCompositionstart(event) {
        if (!isField(event.target))
            return;
        isComposing = true;
        composedText.value = event.target.value;
    }
    function onCompositionend(event) {
        const field = event.target;
        if (!isComposing || !isField(field))
            return;
        isComposing = false;
        // Some browsers send the last `input` only after this event. Without the
        // final text in the model, the field would go back to the text before it.
        if (field.value !== composedText.value)
            onInput(event);
        reconcileAfterFlush(field);
    }
    return {
        composedText,
        cancel,
        reconcileAfterFlush,
        onInput,
        onCompositionstart,
        onCompositionend,
    };
}
