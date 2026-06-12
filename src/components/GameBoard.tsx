import type { BoardSize, CardData, CardState, GameMode } from '../types'
import { Card } from './Card'

interface GameBoardProps {
  cards: CardData[]
  cardStates: Record<string, CardState>
  onSelectCard: (id: string) => void
  currentPlayer: 0 | 1
  playerNames: [string, string]
  gameMode: GameMode
  boardSize: BoardSize
  matchedBy: Record<string, 0 | 1>
}

const gridRows: Record<BoardSize, string> = {
  9: 'grid-rows-3',
  12: 'grid-rows-4',
  15: 'grid-rows-5',
}

export function GameBoard({
  cards,
  cardStates,
  onSelectCard,
  currentPlayer,
  playerNames,
  gameMode,
  boardSize,
  matchedBy,
}: GameBoardProps) {
  return (
    <div className="flex flex-col items-center gap-2 w-full flex-1 min-h-0">
      <div className="text-center">
        <p className="text-xl text-gray-500">Current turn</p>
        <p
          className={`text-3xl font-bold ${
            currentPlayer === 0 ? 'text-player1' : 'text-player2'
          }`}
        >
          {playerNames[currentPlayer]}
        </p>
      </div>

      <div className={`grid grid-cols-3 ${gridRows[boardSize]} gap-2 w-full flex-1 min-h-0`}>
        {cards.map((card) => (
          <Card
            key={card.id}
            card={card}
            state={cardStates[card.id]}
            onSelect={onSelectCard}
            gameMode={gameMode}
            boardSize={boardSize}
            currentPlayer={currentPlayer}
            matchedByPlayer={matchedBy[card.id]}
          />
        ))}
      </div>

      <p className="text-base text-gray-400">
        Select 3 root words that share the same {gameMode}
      </p>
    </div>
  )
}
