import type { BoardSize, CardData, CefrLevel, GameMode, PotentialCard } from '../types'
import { getRootsByAffix } from '../data/wordFamilies'

const RECENT_KEY = 'word-family-game-recent'
const MAX_RECENT_GAMES = 5

function shuffle<T>(array: T[]): T[] {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** Get recently used root words from localStorage */
function getRecentRoots(): Set<string> {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    if (!raw) return new Set()
    const games: string[][] = JSON.parse(raw)
    return new Set(games.flat())
  } catch {
    return new Set()
  }
}

/** Save this game's root words to the recent history */
function saveRecentRoots(roots: string[]): void {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    const games: string[][] = raw ? JSON.parse(raw) : []
    games.unshift(roots)
    // Keep only the last N games
    while (games.length > MAX_RECENT_GAMES) games.pop()
    localStorage.setItem(RECENT_KEY, JSON.stringify(games))
  } catch {
    // ignore storage errors
  }
}

/**
 * Weighted random selection of suffixes.
 * Suffixes with more available roots are more likely to be chosen,
 * which naturally avoids bottleneck suffixes (e.g. -ness with only 3 roots).
 */
function weightedSuffixPick(
  suffixPool: [string, number][],
  count: number
): string[] {
  const picked: string[] = []
  const remaining = [...suffixPool]

  for (let i = 0; i < count && remaining.length > 0; i++) {
    const totalWeight = remaining.reduce((sum, [, w]) => sum + w, 0)
    let rand = Math.random() * totalWeight
    let chosenIdx = 0

    for (let j = 0; j < remaining.length; j++) {
      rand -= remaining[j][1]
      if (rand <= 0) {
        chosenIdx = j
        break
      }
    }

    picked.push(remaining[chosenIdx][0])
    remaining.splice(chosenIdx, 1)
  }

  return picked
}

export function generateBoard(
  boardSize: BoardSize,
  maxLevel: CefrLevel,
  gameMode: GameMode = 'suffix'
): CardData[] {
  const affixMap = getRootsByAffix(maxLevel, gameMode)
  const groupCount = boardSize / 3
  const recentRoots = getRecentRoots()
  const label = gameMode === 'suffix' ? 'suffixes' : 'prefixes'

  // Build weighted affix list: more roots = higher weight
  // Affixes where all roots were recently used get downweighted
  const eligibleAffixes: [string, number][] = []
  for (const [affix, cards] of affixMap.entries()) {
    if (cards.length < 3) continue

    const freshCount = cards.filter((c: PotentialCard) => !recentRoots.has(c.family)).length
    const weight = freshCount >= 3 ? cards.length * 2 : cards.length
    eligibleAffixes.push([affix, weight])
  }

  if (eligibleAffixes.length < groupCount) {
    throw new Error(
      `Not enough ${label} available at level ${maxLevel}. ` +
        `Need ${groupCount} but only ${eligibleAffixes.length} have 3+ roots. ` +
        `Try a higher CEFR level.`
    )
  }

  // Weighted pick of affixes (favors larger pools + fresh words)
  const chosenAffixes = weightedSuffixPick(eligibleAffixes, eligibleAffixes.length)

  // Track used root words to prevent the same root appearing twice on the board
  const usedRoots = new Set<string>()
  const cards: CardData[] = []
  let idCounter = 0
  let affixesUsed = 0

  for (const affix of chosenAffixes) {
    if (affixesUsed >= groupCount) break

    const available = affixMap.get(affix)!
    const unused = available.filter((c: PotentialCard) => !usedRoots.has(c.family))

    if (unused.length < 3) continue

    // Prefer roots that haven't been seen recently
    const fresh = unused.filter((c: PotentialCard) => !recentRoots.has(c.family))
    const pool = fresh.length >= 3 ? fresh : unused
    const chosen: PotentialCard[] = shuffle(pool).slice(0, 3)

    for (const card of chosen) {
      usedRoots.add(card.family)
      cards.push({
        ...card,
        id: `card-${idCounter++}`,
      })
    }

    affixesUsed++
  }

  if (affixesUsed < groupCount) {
    throw new Error(
      `Could not fill the board at level ${maxLevel}. ` +
        `Only found ${affixesUsed} valid ${label} groups. ` +
        `Try a higher CEFR level or smaller board.`
    )
  }

  // Save these roots as recently used
  saveRecentRoots(cards.map((c) => c.family))

  return shuffle(cards)
}
