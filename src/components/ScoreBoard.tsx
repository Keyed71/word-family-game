import type { GameMode, MatchedGroup } from '../types'

interface ScoreBoardProps {
  playerNames: [string, string]
  scores: [number, number]
  currentPlayer: 0 | 1
  matchedSuffixes: MatchedGroup[]
  gameMode: GameMode
}

export function ScoreBoard({
  playerNames,
  scores,
  currentPlayer,
  matchedSuffixes,
  gameMode,
}: ScoreBoardProps) {
  return (
    <div className="flex flex-col gap-4 w-full max-w-4xl">
      <div className="flex justify-between items-stretch gap-6">
        {([0, 1] as const).map((i) => (
          <div
            key={i}
            className={`flex-1 rounded-xl p-5 text-center transition-all duration-300 ${
              currentPlayer === i
                ? i === 0
                  ? 'bg-player1/10 ring-2 ring-player1'
                  : 'bg-player2/10 ring-2 ring-player2'
                : 'bg-gray-50'
            }`}
          >
            <p
              className={`text-lg font-medium ${
                i === 0 ? 'text-player1' : 'text-player2'
              }`}
            >
              {playerNames[i]}
            </p>
            <p className="text-5xl font-bold text-gray-800 mt-1">
              {scores[i]}
            </p>
          </div>
        ))}
      </div>

      {matchedSuffixes.length > 0 && (
        <div className="flex flex-wrap gap-2 justify-center">
          {matchedSuffixes.map((group) => (
            <span
              key={group.suffix}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-correct/10 text-correct text-base font-medium"
            >
              {gameMode === 'prefix' ? `${group.suffix}-` : `-${group.suffix}`}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
