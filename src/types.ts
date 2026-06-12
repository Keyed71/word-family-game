export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1'

export const CEFR_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1']

export type BoardSize = 9 | 12 | 15

export type GameMode = 'suffix' | 'prefix'

export interface WordEntry {
  word: string
  pos: string | string[]
  level: CefrLevel
  suffix: string | null
  is_root?: boolean
}

/** A potential card before board assignment (root can appear in multiple suffix groups) */
export interface PotentialCard {
  rootWord: string
  derivedWord: string
  suffix: string
  level: CefrLevel
  family: string
}

/** A card on the game board */
export interface CardData {
  id: string
  rootWord: string
  derivedWord: string
  suffix: string
  level: CefrLevel
  family: string
}

export type CardState = 'default' | 'selected' | 'flipped' | 'correct' | 'wrong' | 'matched'

export type GamePhase = 'setup' | 'playing' | 'gameover'

export interface GameConfig {
  boardSize: BoardSize
  maxLevel: CefrLevel
  playerNames: [string, string]
  gameMode: GameMode
}

export interface MatchedGroup {
  suffix: string
  cards: { rootWord: string; derivedWord: string }[]
}

export interface GameState {
  phase: GamePhase
  config: GameConfig
  cards: CardData[]
  cardStates: Record<string, CardState>
  selectedIds: string[]
  currentPlayer: 0 | 1
  scores: [number, number]
  matchedGroups: MatchedGroup[]
  matchedBy: Record<string, 0 | 1>
  isChecking: boolean
}

export type GameAction =
  | { type: 'START_GAME'; config: GameConfig }
  | { type: 'SELECT_CARD'; id: string }
  | { type: 'FLIP_CARDS' }
  | { type: 'CHECK_MATCH' }
  | { type: 'RESOLVE_CORRECT' }
  | { type: 'RESOLVE_WRONG' }
  | { type: 'RESET' }
