/** `conflict` says what to do when someone else changed the record first. */
export function problemFor(result, conflict) {
    if (result.reason === 'conflict')
        return { title: 'Changed by someone else', message: conflict };
    if (result.reason === 'refused')
        return {
            title: 'You no longer have permission',
            message: 'Nothing was changed. Ask a workspace admin for access, then try again.',
        };
    return {
        title: 'The server did not respond',
        message: 'Nothing was changed. Try again.',
    };
}
