/**
 * `@ghostvue/core/board`: the records and move rules of `GhostBoard`, without
 * Vue.
 *
 * Every export is public and follows semantic versioning.
 */

export {
  boardPosition,
  currentBoardPlacement,
  indexBoard,
  isUnchangedBoardMove,
  isValidBoardPlacement,
  sameBoardPlacement,
} from './board-model.js'
export type {
  BoardCard,
  BoardCardEntry,
  BoardCardId,
  BoardColumn,
  BoardColumnId,
  BoardIndex,
  BoardIndexProblems,
  BoardMoveOutcome,
  BoardMoveRequest,
  BoardPlacement,
  BoardPosition,
} from './board-model.js'
