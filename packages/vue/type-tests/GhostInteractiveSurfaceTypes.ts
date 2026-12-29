import type { GhostCardProps, InteractiveEffect } from '../src'
import { markUsed } from './mark-used'

// The playground experiments are not part of the published effect list.
// @ts-expect-error -- Gravity Well is an experiment.
const gravity: InteractiveEffect = 'gravity-well'
// @ts-expect-error -- Digital Decay is an experiment.
const decay: InteractiveEffect = 'digital-decay'

// GhostCard stays Spotlight only.
const card: GhostCardProps = { effects: ['spotlight'] }
// @ts-expect-error -- Card has none of the other effect layers.
const tiltingCard: GhostCardProps = { effects: ['tilt'] }

markUsed(gravity, decay, card, tiltingCard)
