export interface FlaggedEntry {
  rootWord: string
  derivedWord: string
  suffix: string
  family: string
  flaggedAt: string
}

const STORAGE_KEY = 'word-family-game-flagged'

export function getFlaggedWords(): FlaggedEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function flagWord(entry: Omit<FlaggedEntry, 'flaggedAt'>): void {
  const existing = getFlaggedWords()
  // Don't add duplicates
  if (existing.some((e) => e.rootWord === entry.rootWord && e.suffix === entry.suffix)) {
    return
  }
  existing.push({ ...entry, flaggedAt: new Date().toISOString() })
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing))
}

export function removeFlaggedWord(rootWord: string, suffix: string): void {
  const existing = getFlaggedWords()
  const filtered = existing.filter(
    (e) => !(e.rootWord === rootWord && e.suffix === suffix)
  )
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
}

export function clearAllFlagged(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export function exportFlaggedAsText(): string {
  const entries = getFlaggedWords()
  if (entries.length === 0) return 'No flagged words.'
  return entries
    .map((e) => `${e.rootWord} → ${e.derivedWord} (suffix: -${e.suffix}, family: ${e.family})`)
    .join('\n')
}
