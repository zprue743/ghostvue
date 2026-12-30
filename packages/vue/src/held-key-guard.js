/**
 * A `keydown` listener for buttons that keyboard focus can land on while a key
 * is still down. A held Enter clicks a button again and again, and a held Space
 * clicks the button it is released on. Only a Space that went down on the same
 * button may press it, so a slow press still works.
 */
export function createHeldKeyGuard() {
    let spaceTarget = null;
    return (event) => {
        if (event.key !== 'Enter' && event.key !== ' ')
            return;
        if (!event.repeat) {
            spaceTarget = event.key === ' ' ? event.currentTarget : null;
        }
        else if (event.key === 'Enter' || spaceTarget !== event.currentTarget) {
            event.preventDefault();
        }
    };
}
