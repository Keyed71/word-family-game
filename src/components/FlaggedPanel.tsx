import { useState } from 'react'
import {
  getFlaggedWords,
  removeFlaggedWord,
  clearAllFlagged,
  exportFlaggedAsText,
  type FlaggedEntry,
} from '../utils/flaggedWords'

export function FlaggedPanel() {
  const [entries, setEntries] = useState<FlaggedEntry[]>(getFlaggedWords)
  const [copied, setCopied] = useState(false)

  if (entries.length === 0) return null

  function handleRemove(entry: FlaggedEntry) {
    removeFlaggedWord(entry.rootWord, entry.suffix)
    setEntries(getFlaggedWords())
  }

  function handleClearAll() {
    clearAllFlagged()
    setEntries([])
  }

  function handleCopy() {
    navigator.clipboard.writeText(exportFlaggedAsText())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="w-full rounded-xl border-2 border-amber-200 bg-amber-50 p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-amber-700 uppercase tracking-wide">
          Flagged Words ({entries.length})
        </h2>
        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className="text-xs px-3 py-1.5 rounded-lg bg-amber-200 text-amber-800 hover:bg-amber-300 font-medium transition-colors"
          >
            {copied ? 'Copied!' : 'Copy List'}
          </button>
          <button
            onClick={handleClearAll}
            className="text-xs px-3 py-1.5 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 font-medium transition-colors"
          >
            Clear All
          </button>
        </div>
      </div>
      <div className="space-y-2">
        {entries.map((entry) => (
          <div
            key={`${entry.rootWord}-${entry.suffix}`}
            className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                -{entry.suffix}
              </span>
              <span className="text-sm text-gray-700">
                <span className="font-semibold">{entry.rootWord}</span>
                {' \u2192 '}
                <span>{entry.derivedWord}</span>
              </span>
            </div>
            <button
              onClick={() => handleRemove(entry)}
              className="text-gray-400 hover:text-red-500 transition-colors text-lg leading-none"
              title="Remove flag"
            >
              \u00d7
            </button>
          </div>
        ))}
      </div>
      <p className="text-xs text-amber-600 mt-3">
        Edit the source data at: src/data/word_families_COMPLETE.json
      </p>
    </div>
  )
}
