import { useState } from 'react'
import type { BoardSize, CefrLevel, GameConfig, GameMode } from '../types'
import { CEFR_ORDER } from '../types'
import { getAvailableAffixes } from '../data/wordFamilies'
import { FlaggedPanel } from './FlaggedPanel'

interface GameSetupProps {
  onStart: (config: GameConfig) => void
  onOpenEditor: () => void
}

const boardSizeOptions: { value: BoardSize; label: string; desc: string }[] = [
  { value: 9, label: '9 cards', desc: '3 groups' },
  { value: 12, label: '12 cards', desc: '4 groups' },
  { value: 15, label: '15 cards', desc: '5 groups' },
]

export function GameSetup({ onStart, onOpenEditor }: GameSetupProps) {
  const [boardSize, setBoardSize] = useState<BoardSize>(9)
  const [maxLevel, setMaxLevel] = useState<CefrLevel>('B2')
  const [player1, setPlayer1] = useState('')
  const [player2, setPlayer2] = useState('')
  const [gameMode, setGameMode] = useState<GameMode>('suffix')

  const availableAffixes = getAvailableAffixes(maxLevel, gameMode)
  const requiredGroups = boardSize / 3
  const canStart = availableAffixes.length >= requiredGroups
  const modeLabel = gameMode === 'prefix' ? 'prefix' : 'suffix'

  function handleStart() {
    onStart({
      boardSize,
      maxLevel,
      playerNames: [player1 || 'Player 1', player2 || 'Player 2'],
      gameMode,
    })
  }

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-xl">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-gray-800">Word Family Game</h1>
        <p className="text-lg text-gray-500 mt-3">
          Find the root words that share the same hidden {modeLabel}
        </p>
      </div>

      {/* Player Names */}
      <div className="w-full space-y-3">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
          Players
        </h2>
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="Player 1"
            value={player1}
            onChange={(e) => setPlayer1(e.target.value)}
            className="flex-1 px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-player1 focus:outline-none text-lg text-gray-800 placeholder-gray-400"
          />
          <input
            type="text"
            placeholder="Player 2"
            value={player2}
            onChange={(e) => setPlayer2(e.target.value)}
            className="flex-1 px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-player2 focus:outline-none text-lg text-gray-800 placeholder-gray-400"
          />
        </div>
      </div>

      {/* Game Mode */}
      <div className="w-full space-y-3">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
          Game Mode
        </h2>
        <div className="flex gap-2">
          {(['suffix', 'prefix'] as GameMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setGameMode(mode)}
              className={`flex-1 py-3.5 rounded-lg transition-all text-center ${
                gameMode === mode
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <span className="block font-semibold text-base capitalize">{mode}es</span>
              <span
                className={`block text-xs mt-0.5 ${
                  gameMode === mode ? 'text-blue-200' : 'text-gray-400'
                }`}
              >
                {mode === 'suffix' ? 'e.g. -able, -tion' : 'e.g. un-, re-'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* CEFR Level */}
      <div className="w-full space-y-3">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
          Max CEFR Level
        </h2>
        <div className="flex gap-2">
          {CEFR_ORDER.map((level) => (
            <button
              key={level}
              onClick={() => setMaxLevel(level)}
              className={`flex-1 py-3 rounded-lg font-semibold text-base transition-all ${
                maxLevel === level
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {level}
            </button>
          ))}
        </div>
        <p className="text-sm text-gray-400 text-center">
          {availableAffixes.length} {modeLabel}es available at {maxLevel} level
        </p>
      </div>

      {/* Board Size */}
      <div className="w-full space-y-3">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
          Board Size
        </h2>
        <div className="flex gap-2">
          {boardSizeOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setBoardSize(opt.value)}
              className={`flex-1 py-3.5 rounded-lg transition-all text-center ${
                boardSize === opt.value
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <span className="block font-semibold text-base">{opt.label}</span>
              <span
                className={`block text-xs mt-0.5 ${
                  boardSize === opt.value ? 'text-blue-200' : 'text-gray-400'
                }`}
              >
                {opt.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Start Button */}
      <button
        onClick={handleStart}
        disabled={!canStart}
        className={`w-full py-4 rounded-xl font-bold text-xl transition-all ${
          canStart
            ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg hover:shadow-xl active:scale-[0.98]'
            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
        }`}
      >
        Start Game
      </button>
      {!canStart && (
        <p className="text-sm text-red-500 -mt-4">
          Not enough {modeLabel}es at this level. Try a higher CEFR level or smaller
          board.
        </p>
      )}

      {/* Editor Link */}
      <button
        onClick={onOpenEditor}
        className="text-sm text-blue-500 hover:text-blue-700 underline underline-offset-2 transition-colors"
      >
        Edit Word Data
      </button>

      {/* Flagged Words Panel */}
      <FlaggedPanel />
    </div>
  )
}
