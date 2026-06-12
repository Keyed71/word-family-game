import { useState } from 'react'
import type { BoardSize, CardData, CardState, GameMode } from '../types'
import { flagWord } from '../utils/flaggedWords'

interface CardProps {
  card: CardData
  state: CardState
  onSelect: (id: string) => void
  gameMode: GameMode
  boardSize: BoardSize
  currentPlayer: 0 | 1
  matchedByPlayer?: 0 | 1
}

const levelColors: Record<string, string> = {
  A1: 'bg-green-100 text-green-700',
  A2: 'bg-emerald-100 text-emerald-700',
  B1: 'bg-blue-100 text-blue-700',
  B2: 'bg-purple-100 text-purple-700',
  C1: 'bg-red-100 text-red-700',
}

function isFlippedSide(state: CardState): boolean {
  return state === 'flipped' || state === 'correct' || state === 'wrong' || state === 'matched'
}

function getOuterClass(state: CardState): string {
  switch (state) {
    case 'correct':
      return 'animate-pop'
    case 'wrong':
      return 'animate-shake'
    default:
      return ''
  }
}

function getFrontClass(state: CardState): string {
  switch (state) {
    case 'default':
      return 'bg-white border-2 border-gray-200 hover:border-blue-400 hover:shadow-lg'
    case 'selected':
      return 'bg-selected-light border-2 border-selected ring-2 ring-selected/30 shadow-lg'
    default:
      return 'bg-white border-2 border-gray-200'
  }
}

function getBackClass(state: CardState, player: 0 | 1): string {
  switch (state) {
    case 'correct':
    case 'matched':
      return player === 0
        ? 'bg-player1-light border-2 border-player1'
        : 'bg-player2-light border-2 border-player2'
    case 'wrong':
      return 'bg-wrong-light border-2 border-wrong'
    default:
      return 'bg-blue-50 border-2 border-blue-300'
  }
}

const rootFontSize: Record<BoardSize, string> = {
  9: 'text-3xl',
  12: 'text-2xl',
  15: 'text-xl',
}

const derivedFontSize: Record<BoardSize, string> = {
  9: 'text-2xl',
  12: 'text-xl',
  15: 'text-lg',
}

export function Card({ card, state, onSelect, gameMode, boardSize, currentPlayer, matchedByPlayer }: CardProps) {
  const isInteractive = state === 'default' || state === 'selected'
  const flipped = isFlippedSide(state)
  const [flagged, setFlagged] = useState(false)

  // For matched cards use who found them; for correct (in-progress) use currentPlayer
  const teamPlayer = state === 'matched' ? (matchedByPlayer ?? currentPlayer) : currentPlayer

  function handleFlag(e: React.MouseEvent) {
    e.stopPropagation()
    flagWord({
      rootWord: card.rootWord,
      derivedWord: card.derivedWord,
      suffix: card.suffix,
      family: card.family,
    })
    setFlagged(true)
  }

  return (
    <div
      className={`card-perspective ${getOuterClass(state)}`}
      style={{ perspective: '600px' }}
    >
      <button
        onClick={() => isInteractive && onSelect(card.id)}
        disabled={!isInteractive}
        className={`
          card-inner relative w-full h-full
          transition-transform duration-500 ease-in-out
          select-none
        `}
        style={{
          transformStyle: 'preserve-3d',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* Front: Root word */}
        <div
          className={`
            absolute inset-0 rounded-2xl p-4
            flex flex-col items-center justify-center gap-3
            cursor-pointer
            ${getFrontClass(state)}
          `}
          style={{ backfaceVisibility: 'hidden' }}
        >
          <span className={`${rootFontSize[boardSize]} font-bold text-gray-800 tracking-wide`}>
            {card.rootWord}
          </span>
          <span
            className={`text-sm font-bold px-2 py-0.5 rounded-full ${levelColors[card.level] ?? ''}`}
          >
            {card.level}
          </span>
        </div>

        {/* Back: Derived word + suffix badge */}
        <div
          className={`
            absolute inset-0 rounded-2xl p-4
            flex flex-col items-center justify-center gap-3
            ${getBackClass(state, teamPlayer)}
          `}
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <span className={`${derivedFontSize[boardSize]} font-bold text-gray-800 tracking-wide`}>
            {card.derivedWord}
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-600 text-white text-sm font-bold">
            {gameMode === 'prefix' ? `${card.suffix}-` : `-${card.suffix}`}
          </span>
          {/* Flag button — small, top-right corner */}
          {(state === 'correct' || state === 'wrong' || state === 'matched') && (
            <button
              onClick={handleFlag}
              className={`absolute top-2 right-2 p-1.5 rounded-full transition-colors text-xs ${
                flagged
                  ? 'bg-amber-200 text-amber-700'
                  : 'bg-white/60 text-gray-400 hover:bg-amber-100 hover:text-amber-600'
              }`}
              title={flagged ? 'Flagged for review' : 'Flag as incorrect'}
            >
              {flagged ? '\u2691' : '\u2690'}
            </button>
          )}
        </div>
      </button>
    </div>
  )
}
