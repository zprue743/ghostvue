import { onUnmounted } from 'vue';
const counts = new WeakMap();
/** How many of each part a field contains, for its development warnings. */
export function getFieldPartCount(context) {
    let count = counts.get(context);
    if (!count) {
        count = { label: 0, description: 0, error: 0 };
        counts.set(context, count);
    }
    return count;
}
/** Called in the setup of a part, in development only. */
export function countFieldPart(context, part) {
    const count = getFieldPartCount(context);
    count[part] += 1;
    onUnmounted(() => {
        count[part] -= 1;
    });
}
