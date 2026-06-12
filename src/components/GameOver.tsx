import type { GameMode, MatchedGroup } from '../types'

interface GameOverProps {
  playerNames: [string, string]
  scores: [number, number]
  matchedGroups: MatchedGroup[]
  gameMode: GameMode
  onPlayAgain: () => void
  onNewSettings: () => void
}

export function GameOver({
  playerNames,
  scores,
  matchedGroups,
  gameMode,
  onPlayAgain,
  onNewSettings,
}: GameOverProps) {
  const winner =
    scores[0] > scores[1] ? 0 : scores[1] > scores[0] ? 1 : null

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-2xl">
      <div className="text-center">
        <h2 className="text-6xl font-bold text-gray-800">Game Over!</h2>
        {winner !== null ? (
          <p
            className={`text-3xl font-bold mt-4 ${
              winner === 0 ? 'text-player1' : 'text-player2'
            }`}
          >
            {playerNames[winner]} wins!
          </p>
        ) : (
          <p className="text-3xl font-bold mt-4 text-gray-500">It's a draw!</p>
        )}
      </div>

      {/* Scores */}
      <div className="flex gap-8 text-center">
        {([0, 1] as const).map((i) => (
          <div
            key={i}
            className={`px-12 py-6 rounded-xl ${
              winner === i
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
            <p className="text-6xl font-bold text-gray-800 mt-2">
              {scores[i]}
            </p>
          </div>
        ))}
      </div>

      {/* Review: suffix groups with root → derived mapping */}
      <div className="w-full space-y-4">
        <h3 className="text-base font-semibold text-gray-500 uppercase tracking-wide text-center">
          {gameMode === 'prefix' ? 'Prefix' : 'Suffix'} Groups
        </h3>
        <div className="space-y-3">
          {matchedGroups.map((group) => (
            <div
              key={group.suffix}
              className="flex items-start gap-4 bg-gray-50 rounded-xl px-6 py-4"
            >
              <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-blue-100 text-blue-700 text-base font-bold shrink-0 mt-0.5">
                {gameMode === 'prefix' ? `${group.suffix}-` : `-${group.suffix}`}
              </span>
              <div className="text-gray-600 text-base space-y-1">
                {group.cards.map((c) => (
                  <p key={c.rootWord}>
                    <span className="font-semibold text-gray-800">{c.rootWord}</span>
                    {' \u2192 '}
                    <span className="text-gray-600">{c.derivedWord}</span>
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-4 w-full">
        <button
          onClick={onPlayAgain}
          className="flex-1 py-4 rounded-xl bg-blue-600 text-white font-bold text-lg hover:bg-blue-700 transition-all shadow-lg active:scale-[0.98]"
        >
          Play Again
        </button>
        <button
          onClick={onNewSettings}
          className="flex-1 py-4 rounded-xl bg-gray-100 text-gray-700 font-bold text-lg hover:bg-gray-200 transition-all active:scale-[0.98]"
        >
          New Settings
        </button>
      </div>
    </div>
  )
}
