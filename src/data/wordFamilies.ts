import oxfordData from './word_families_COMPLETE.json'
import bncCocaData from './bnc_coca_families.json'
import defaultOverridesData from './default_overrides.json'
import type { CefrLevel, GameMode, PotentialCard, WordEntry } from '../types'
import { CEFR_ORDER } from '../types'

// --- Types for the two data sources ---

interface OxfordRawData {
  high_confidence: Record<string, WordEntry[]>
}

interface BncCocaFamily {
  level: CefrLevel
  band: number
  derivations: Array<{ word: string; suffix: string; type?: 'suffix' | 'prefix'; rootWord?: string }>
}

type BncCocaRawData = Record<string, BncCocaFamily>

// --- Editor overrides (stored in localStorage) ---

export interface EditorOverrides {
  /** Derivations hidden from gameplay */
  hidden: Array<{ root: string; derived: string; suffix: string }>
  /** Custom derivations added by the user */
  added: Array<{
    root: string
    derived: string
    suffix: string
    level: CefrLevel
    affixType: 'suffix' | 'prefix'
  }>
  /** CEFR level overrides — key is "root|derived|suffix", value is new level */
  levelOverrides?: Record<string, CefrLevel>
  /** Entries the user has explicitly reviewed — bulk actions won't touch these */
  curated?: string[]
}

// v2 (Nov 2026): curated suffix list rebuilt; older per-device edits are ignored so every device gets it
const EDITOR_KEY = 'word-family-game-editor-v2'

/**
 * Baked-in default edits, shipped with the build.
 * Applied on any device that has no local edits of its own (e.g. the hub,
 * classroom machines) so everyone sees the curated word set without importing.
 * A device's own localStorage edits take precedence once it has any.
 */
const DEFAULT_OVERRIDES = defaultOverridesData as EditorOverrides

function cloneDefaultOverrides(): EditorOverrides {
  return JSON.parse(JSON.stringify(DEFAULT_OVERRIDES))
}

export function getEditorOverrides(): EditorOverrides {
  try {
    const raw = localStorage.getItem(EDITOR_KEY)
    if (!raw) return cloneDefaultOverrides()
    return JSON.parse(raw)
  } catch {
    return cloneDefaultOverrides()
  }
}

export function saveEditorOverrides(overrides: EditorOverrides): void {
  localStorage.setItem(EDITOR_KEY, JSON.stringify(overrides))
}

// --- Unified data access ---

const oxford = oxfordData as OxfordRawData
const bncCoca = bncCocaData as BncCocaRawData

function cefrAtOrBelow(level: CefrLevel, maxLevel: CefrLevel): boolean {
  return CEFR_ORDER.indexOf(level) <= CEFR_ORDER.indexOf(maxLevel)
}

/**
 * Build a lookup of individual word → CEFR level from Oxford data.
 * This gives us per-word levels (e.g., "endless" = C1) rather than
 * per-family levels (e.g., all of "end" family = A1).
 * Used to cross-reference BNC/COCA words that only have band-level data.
 */
const oxfordWordLevel = new Map<string, CefrLevel>()
for (const words of Object.values(oxford.high_confidence)) {
  for (const entry of words) {
    if (entry.word && entry.level) {
      oxfordWordLevel.set(entry.word.toLowerCase(), entry.level)
    }
  }
}

/** Get the best available level for a derived word */
function getDerivedWordLevel(derivedWord: string, fallbackLevel: CefrLevel): CefrLevel {
  return oxfordWordLevel.get(derivedWord.toLowerCase()) || fallbackLevel
}

/** A flat entry representing one root→derived relationship */
export interface FamilyEntry {
  root: string
  derived: string
  suffix: string
  level: CefrLevel
  source: 'oxford' | 'bnc-coca'
  affixType: 'suffix' | 'prefix'
}

/**
 * Returns ALL family entries from both datasets (before filtering).
 * Used by the editor to show the full dataset.
 */
export function getAllFamilyEntries(): FamilyEntry[] {
  const entries: FamilyEntry[] = []
  const seen = new Set<string>()
  const overrides = getEditorOverrides()
  const levelOverrides = overrides.levelOverrides || {}

  // Oxford data (all suffixes, no prefixes)
  for (const [, words] of Object.entries(oxford.high_confidence)) {
    const rootEntry = words.find((w) => w.is_root)
    if (!rootEntry) continue

    for (const entry of words) {
      if (entry.suffix && entry.suffix !== 'irregular' && !entry.is_root) {
        const key = `${rootEntry.word}|${entry.word}|${entry.suffix}`
        if (!seen.has(key)) {
          seen.add(key)
          entries.push({
            root: rootEntry.word,
            derived: entry.word,
            suffix: entry.suffix,
            level: levelOverrides[key] || entry.level,
            source: 'oxford',
            affixType: 'suffix',
          })
        }
      }
    }
  }

  // BNC/COCA data (has both suffix and prefix types)
  // Cross-reference with Oxford per-word levels where available
  // For prefix derivations, use rootWord (the actual base the prefix attaches to)
  for (const [headword, family] of Object.entries(bncCoca)) {
    for (const deriv of family.derivations) {
      const root = deriv.rootWord || headword
      const key = `${root}|${deriv.word}|${deriv.suffix}`
      if (!seen.has(key)) {
        seen.add(key)
        entries.push({
          root,
          derived: deriv.word,
          suffix: deriv.suffix,
          level: levelOverrides[key] || getDerivedWordLevel(deriv.word, family.level),
          source: 'bnc-coca',
          affixType: deriv.type || 'suffix',
        })
      }
    }
  }

  return entries
}

/**
 * Returns potential cards grouped by affix (suffix or prefix).
 * Merges Oxford + BNC/COCA data, applies editor overrides.
 * When mode is 'suffix', returns suffix groups only.
 * When mode is 'prefix', returns prefix groups only.
 */
export function getRootsByAffix(
  maxLevel: CefrLevel,
  mode: GameMode
): Map<string, PotentialCard[]> {
  const affixMap = new Map<string, PotentialCard[]>()
  const overrides = getEditorOverrides()

  const hiddenSet = new Set(
    overrides.hidden.map((h) => `${h.root}|${h.derived}|${h.suffix}`)
  )
  const levelOverrides = overrides.levelOverrides || {}

  function addCard(
    root: string,
    derived: string,
    affix: string,
    level: CefrLevel,
    family: string
  ) {
    // Apply level override if one exists
    const key = `${root}|${derived}|${affix}`
    const effectiveLevel = levelOverrides[key] || level

    if (!cefrAtOrBelow(effectiveLevel, maxLevel)) return
    if (hiddenSet.has(key)) return

    const card: PotentialCard = {
      rootWord: root,
      derivedWord: derived,
      suffix: affix,
      level: effectiveLevel,
      family,
    }
    const existing = affixMap.get(affix)
    if (existing) {
      existing.push(card)
    } else {
      affixMap.set(affix, [card])
    }
  }

  const seen = new Set<string>()

  // Oxford data (suffix only — no prefix data in Oxford)
  if (mode === 'suffix') {
    for (const [family, words] of Object.entries(oxford.high_confidence)) {
      const rootEntry = words.find((w) => w.is_root)
      if (!rootEntry) continue

      for (const entry of words) {
        if (entry.suffix && entry.suffix !== 'irregular' && !entry.is_root) {
          const key = `${rootEntry.word}|${entry.word}|${entry.suffix}`
          seen.add(key)
          addCard(rootEntry.word, entry.word, entry.suffix, entry.level, family)
        }
      }
    }
  }

  // BNC/COCA data (filter by type)
  // Cross-reference with Oxford per-word levels where available
  // For prefix derivations, use rootWord (the actual base the prefix attaches to)
  for (const [headword, family] of Object.entries(bncCoca)) {
    for (const deriv of family.derivations) {
      const derivType = deriv.type || 'suffix'
      if (derivType !== mode) continue

      const root = deriv.rootWord || headword
      const key = `${root}|${deriv.word}|${deriv.suffix}`
      if (!seen.has(key)) {
        seen.add(key)
        addCard(root, deriv.word, deriv.suffix, getDerivedWordLevel(deriv.word, family.level), headword)
      }
    }
  }

  // User-created entries (filter by type)
  for (const entry of overrides.added) {
    const entryType = entry.affixType || 'suffix'
    if (entryType === mode) {
      addCard(entry.root, entry.derived, entry.suffix, entry.level, entry.root)
    }
  }

  return affixMap
}

/** Backwards-compatible alias — returns suffix groups only */
export function getRootsBySuffix(
  maxLevel: CefrLevel
): Map<string, PotentialCard[]> {
  return getRootsByAffix(maxLevel, 'suffix')
}

/** Returns prefix groups */
export function getRootsByPrefix(
  maxLevel: CefrLevel
): Map<string, PotentialCard[]> {
  return getRootsByAffix(maxLevel, 'prefix')
}

/**
 * Returns affixes that have at least `minRoots` available root words.
 */
export function getAvailableAffixes(
  maxLevel: CefrLevel,
  mode: GameMode,
  minRoots: number = 3
): string[] {
  const affixMap = getRootsByAffix(maxLevel, mode)
  return Array.from(affixMap.entries())
    .filter(([, cards]) => cards.length >= minRoots)
    .map(([affix]) => affix)
    .sort()
}

/**
 * Bulk-hide all non-Oxford entries (BNC/COCA-only).
 * Also un-hides any Oxford entries that were previously hidden.
 * Skips any entries the user has explicitly curated.
 * Returns the updated overrides.
 */
export function hideNonOxfordEntries(): EditorOverrides {
  const entries = getAllFamilyEntries()
  const overrides = getEditorOverrides()
  const curatedSet = new Set(overrides.curated || [])

  // Build set of currently hidden keys
  const currentHidden = new Set(
    overrides.hidden.map((h) => `${h.root}|${h.derived}|${h.suffix}`)
  )

  // Add all non-curated BNC/COCA entries to hidden
  const newHidden: EditorOverrides['hidden'] = []
  for (const entry of entries) {
    const key = `${entry.root}|${entry.derived}|${entry.suffix}`
    if (entry.source === 'bnc-coca' && !currentHidden.has(key) && !curatedSet.has(key)) {
      newHidden.push({ root: entry.root, derived: entry.derived, suffix: entry.suffix })
    }
  }

  // Oxford keys — un-hide non-curated Oxford entries
  const oxfordKeys = new Set(
    entries.filter((e) => e.source === 'oxford').map((e) => `${e.root}|${e.derived}|${e.suffix}`)
  )

  const mergedHidden = [
    // Keep existing hidden entries, but remove non-curated Oxford entries
    ...overrides.hidden.filter((h) => {
      const key = `${h.root}|${h.derived}|${h.suffix}`
      if (oxfordKeys.has(key) && !curatedSet.has(key)) return false
      return true
    }),
    ...newHidden,
  ]

  const updated: EditorOverrides = {
    ...overrides,
    hidden: mergedHidden,
  }
  saveEditorOverrides(updated)
  return updated
}

/** Mark an entry as curated (user has explicitly reviewed it) */
export function curateEntry(root: string, derived: string, suffix: string): void {
  const overrides = getEditorOverrides()
  const key = `${root}|${derived}|${suffix}`
  const curated = new Set(overrides.curated || [])
  curated.add(key)
  saveEditorOverrides({ ...overrides, curated: Array.from(curated) })
}

/** Remove curated status from an entry */
export function uncurateEntry(root: string, derived: string, suffix: string): void {
  const overrides = getEditorOverrides()
  const key = `${root}|${derived}|${suffix}`
  const curated = new Set(overrides.curated || [])
  curated.delete(key)
  saveEditorOverrides({ ...overrides, curated: Array.from(curated) })
}

/** Export overrides as a JSON string for backup */
export function exportOverrides(): string {
  return JSON.stringify(getEditorOverrides(), null, 2)
}

/** Import overrides from a JSON string. Returns the imported overrides. */
export function importOverrides(json: string): EditorOverrides {
  const data = JSON.parse(json) as EditorOverrides
  // Basic validation
  if (!Array.isArray(data.hidden) || !Array.isArray(data.added)) {
    throw new Error('Invalid overrides format')
  }
  saveEditorOverrides(data)
  return data
}

/** Backwards-compatible alias */
export function getAvailableSuffixes(
  maxLevel: CefrLevel,
  minRoots: number = 3
): string[] {
  return getAvailableAffixes(maxLevel, 'suffix', minRoots)
}
