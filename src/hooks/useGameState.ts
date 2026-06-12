import { useCallback, useEffect, useReducer, useRef } from 'react'
import type { GameState, GameAction, GameConfig, CardState } from '../types'
import { generateBoard } from '../utils/boardGenerator'

const initialState: GameState = {
  phase: 'setup',
  config: { boardSize: 9, maxLevel: 'B2', playerNames: ['Player 1', 'Player 2'], gameMode: 'suffix' },
  cards: [],
  cardStates: {},
  selectedIds: [],
  currentPlayer: 0,
  scores: [0, 0],
  matchedGroups: [],
  matchedBy: {},
  isChecking: false,
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_GAME': {
      const cards = generateBoard(action.config.boardSize, action.config.maxLevel, action.config.gameMode)
      const cardStates: Record<string, CardState> = {}
      for (const card of cards) {
        cardStates[card.id] = 'default'
      }
      return {
        ...initialState,
        phase: 'playing',
        config: action.config,
        cards,
        cardStates,
      }
    }

    case 'SELECT_CARD': {
      if (state.isChecking) return state
      const { id } = action
      const currentState = state.cardStates[id]
      if (currentState === 'matched' || currentState === 'correct' || currentState === 'flipped') {
        return state
      }

      // If already selected, deselect it
      if (state.selectedIds.includes(id)) {
        return {
          ...state,
          selectedIds: state.selectedIds.filter((sid) => sid !== id),
          cardStates: { ...state.cardStates, [id]: 'default' },
        }
      }

      // Can't select more than 3
      if (state.selectedIds.length >= 3) return state

      const newSelected = [...state.selectedIds, id]
      const newCardStates = { ...state.cardStates, [id]: 'selected' as CardState }

      // If 3 selected, trigger the flip sequence
      if (newSelected.length === 3) {
        return {
          ...state,
          selectedIds: newSelected,
          cardStates: newCardStates,
          isChecking: true,
        }
      }

      return {
        ...state,
        selectedIds: newSelected,
        cardStates: newCardStates,
      }
    }

    case 'FLIP_CARDS': {
      // Flip selected cards to reveal the derived word + suffix
      const newCardStates = { ...state.cardStates }
      for (const id of state.selectedIds) {
        newCardStates[id] = 'flipped'
      }
      return { ...state, cardStates: newCardStates }
    }

    case 'CHECK_MATCH': {
      const selectedCards = state.selectedIds.map(
        (id) => state.cards.find((c) => c.id === id)!
      )
      const allSameSuffix = selectedCards.every(
        (c) => c.suffix === selectedCards[0].suffix
      )

      if (allSameSuffix) {
        const newCardStates = { ...state.cardStates }
        for (const id of state.selectedIds) {
          newCardStates[id] = 'correct'
        }
        return { ...state, cardStates: newCardStates }
      } else {
        const newCardStates = { ...state.cardStates }
        for (const id of state.selectedIds) {
          newCardStates[id] = 'wrong'
        }
        return { ...state, cardStates: newCardStates }
      }
    }

    case 'RESOLVE_CORRECT': {
      const selectedCards = state.selectedIds.map(
        (id) => state.cards.find((c) => c.id === id)!
      )
      const newCardStates = { ...state.cardStates }
      const newMatchedBy = { ...state.matchedBy }
      for (const id of state.selectedIds) {
        newCardStates[id] = 'matched'
        newMatchedBy[id] = state.currentPlayer
      }
      const newScores: [number, number] = [...state.scores]
      newScores[state.currentPlayer]++

      const newMatchedGroups = [
        ...state.matchedGroups,
        {
          suffix: selectedCards[0].suffix,
          cards: selectedCards.map((c) => ({
            rootWord: c.rootWord,
            derivedWord: c.derivedWord,
          })),
        },
      ]

      const totalGroups = state.config.boardSize / 3
      const isGameOver = newMatchedGroups.length >= totalGroups

      return {
        ...state,
        cardStates: newCardStates,
        selectedIds: [],
        scores: newScores,
        matchedGroups: newMatchedGroups,
        matchedBy: newMatchedBy,
        isChecking: false,
        phase: isGameOver ? 'gameover' : 'playing',
      }
    }

    case 'RESOLVE_WRONG': {
      const newCardStates = { ...state.cardStates }
      for (const id of state.selectedIds) {
        newCardStates[id] = 'default'
      }
      return {
        ...state,
        cardStates: newCardStates,
        selectedIds: [],
        isChecking: false,
        currentPlayer: state.currentPlayer === 0 ? 1 : 0,
      }
    }

    case 'RESET':
      return initialState

    default:
      return state
  }
}

export function useGameState() {
  const [state, dispatch] = useReducer(gameReducer, initialState)
  const timeoutRef = useRef<number | null>(null)

  // Animation sequence: select 3 → flip → check → resolve
  useEffect(() => {
    if (!state.isChecking || state.selectedIds.length !== 3) return

    const firstCardState = state.cardStates[state.selectedIds[0]]

    // Step 1: Cards are 'selected' → flip them after a short pause
    if (firstCardState === 'selected') {
      timeoutRef.current = window.setTimeout(() => {
        dispatch({ type: 'FLIP_CARDS' })
      }, 300)
      return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current) }
    }

    // Step 2: Cards are 'flipped' → check match after viewing the flip
    if (firstCardState === 'flipped') {
      timeoutRef.current = window.setTimeout(() => {
        dispatch({ type: 'CHECK_MATCH' })
      }, 800)
      return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current) }
    }

    // Step 3: Cards are 'correct' or 'wrong' → resolve
    if (firstCardState === 'correct') {
      timeoutRef.current = window.setTimeout(() => {
        dispatch({ type: 'RESOLVE_CORRECT' })
      }, 1000)
      return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current) }
    }

    if (firstCardState === 'wrong') {
      timeoutRef.current = window.setTimeout(() => {
        dispatch({ type: 'RESOLVE_WRONG' })
      }, 1200)
      return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current) }
    }
  }, [state.isChecking, state.selectedIds, state.cardStates])

  const startGame = useCallback((config: GameConfig) => {
    dispatch({ type: 'START_GAME', config })
  }, [])

  const selectCard = useCallback((id: string) => {
    dispatch({ type: 'SELECT_CARD', id })
  }, [])

  const reset = useCallback(() => {
    dispatch({ type: 'RESET' })
  }, [])

  return { state, startGame, selectCard, reset }
}
