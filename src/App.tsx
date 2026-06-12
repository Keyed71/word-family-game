import { useState } from 'react'
import { useGameState } from './hooks/useGameState'
import { GameSetup } from './components/GameSetup'
import { GameBoard } from './components/GameBoard'
import { ScoreBoard } from './components/ScoreBoard'
import { GameOver } from './components/GameOver'
import { WordEditor } from './components/WordEditor'

const EDITOR_PIN = import.meta.env.VITE_EDITOR_PIN as string | undefined

function App() {
  const { state, startGame, selectCard, reset } = useGameState()
  const [showEditor, setShowEditor] = useState(false)
  const [showPinPrompt, setShowPinPrompt] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [pinError, setPinError] = useState(false)

  function handleOpenEditor() {
    if (!EDITOR_PIN) {
      setShowEditor(true)
    } else {
      setShowPinPrompt(true)
      setPinInput('')
      setPinError(false)
    }
  }

  function submitPin() {
    if (pinInput === EDITOR_PIN) {
      setShowPinPrompt(false)
      setShowEditor(true)
    } else {
      setPinError(true)
      setPinInput('')
    }
  }

  if (showEditor) {
    return <WordEditor onBack={() => setShowEditor(false)} />
  }

  if (state.phase === 'setup') {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center p-8">
        <GameSetup onStart={startGame} onOpenEditor={handleOpenEditor} />
        {showPinPrompt && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl p-8 flex flex-col gap-4 w-72">
              <h2 className="text-lg font-bold text-gray-800 text-center">Editor PIN</h2>
              <input
                autoFocus
                type="password"
                value={pinInput}
                onChange={(e) => { setPinInput(e.target.value); setPinError(false) }}
                onKeyDown={(e) => e.key === 'Enter' && submitPin()}
                placeholder="Enter PIN"
                className={`px-4 py-2 border-2 rounded-lg text-center text-lg tracking-widest focus:outline-none ${
                  pinError ? 'border-red-400 bg-red-50' : 'border-gray-300 focus:border-blue-400'
                }`}
              />
              {pinError && <p className="text-red-500 text-sm text-center">Incorrect PIN</p>}
              <div className="flex gap-2">
                <button
                  onClick={() => setShowPinPrompt(false)}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={submitPin}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Unlock
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    )
  }

  if (state.phase === 'gameover') {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center p-8">
        <GameOver
          playerNames={state.config.playerNames}
          scores={state.scores}
          matchedGroups={state.matchedGroups}
          gameMode={state.config.gameMode}
          onPlayAgain={() => startGame(state.config)}
          onNewSettings={reset}
        />
      </main>
    )
  }

  return (
    <main className="h-screen overflow-hidden bg-gray-100 flex flex-col items-center p-4 gap-3">
      <ScoreBoard
        playerNames={state.config.playerNames}
        scores={state.scores}
        currentPlayer={state.currentPlayer}
        matchedSuffixes={state.matchedGroups}
        gameMode={state.config.gameMode}
      />
      <GameBoard
        cards={state.cards}
        cardStates={state.cardStates}
        onSelectCard={selectCard}
        currentPlayer={state.currentPlayer}
        playerNames={state.config.playerNames}
        gameMode={state.config.gameMode}
        boardSize={state.config.boardSize}
        matchedBy={state.matchedBy}
      />
    </main>
  )
}

export default App
