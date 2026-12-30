/** The states that every form control of the gallery is shown in. */
export const controlStates = [
  { label: 'Normal', invalid: false, disabled: false },
  { label: 'Invalid', invalid: true, disabled: false },
  { label: 'Disabled', invalid: false, disabled: true },
] as const
