import type { ChangeResult } from './billing-server'

/** Why a change did not go through, in words for the person who made it. */
export interface ChangeProblem {
  title: string
  message: string
}

/** `conflict` says what to do when someone else changed the record first. */
export function problemFor(
  result: Extract<ChangeResult<unknown>, { ok: false }>,
  conflict: string,
): ChangeProblem {
  if (result.reason === 'conflict')
    return { title: 'Changed by someone else', message: conflict }
  if (result.reason === 'refused')
    return {
      title: 'You no longer have permission',
      message:
        'Nothing was changed. Ask a workspace admin for access, then try again.',
    }
  return {
    title: 'The server did not respond',
    message: 'Nothing was changed. Try again.',
  }
}
