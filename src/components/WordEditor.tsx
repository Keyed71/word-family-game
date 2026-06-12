import { useState, useMemo } from 'react'
import type { CefrLevel } from '../types'
import { CEFR_ORDER } from '../types'
import {
  getAllFamilyEntries,
  getEditorOverrides,
  saveEditorOverrides,
  hideNonOxfordEntries,
  exportOverrides,
  importOverrides,
  type FamilyEntry,
  type EditorOverrides,
} from '../data/wordFamilies'

interface WordEditorProps {
  onBack: () => void
}

type SortField = 'root' | 'derived' | 'suffix' | 'level' | 'source'
type SortDir = 'asc' | 'desc'

const PAGE_SIZE = 50

const levelColors: Record<string, string> = {
  A1: 'bg-green-100 text-green-700 border-green-300',
  A2: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  B1: 'bg-blue-100 text-blue-700 border-blue-300',
  B2: 'bg-purple-100 text-purple-700 border-purple-300',
  C1: 'bg-red-100 text-red-700 border-red-300',
}

export function WordEditor({ onBack }: WordEditorProps) {
  const [overrides, setOverrides] = useState<EditorOverrides>(getEditorOverrides)

  // Re-fetch entries when overrides change (level overrides affect the returned data)
  const allEntries = useMemo(() => getAllFamilyEntries(), [overrides])

  const [search, setSearch] = useState('')
  const [suffixFilter, setSuffixFilter] = useState<string>('')
  const [levelFilter, setLevelFilter] = useState<CefrLevel | ''>('')
  const [sourceFilter, setSourceFilter] = useState<'oxford' | 'bnc-coca' | ''>('')
  const [affixTypeFilter, setAffixTypeFilter] = useState<'suffix' | 'prefix' | ''>('')
  const [hiddenFilter, setHiddenFilter] = useState<'all' | 'visible' | 'hidden'>('all')
  const [sortField, setSortField] = useState<SortField>('root')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [page, setPage] = useState(0)

  // Add new entry form
  const [showAddForm, setShowAddForm] = useState(false)
  const [newRoot, setNewRoot] = useState('')
  const [newDerived, setNewDerived] = useState('')
  const [newSuffix, setNewSuffix] = useState('')
  const [newLevel, setNewLevel] = useState<CefrLevel>('B1')
  const [newAffixType, setNewAffixType] = useState<'suffix' | 'prefix'>('suffix')

  // Inline editing
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editRoot, setEditRoot] = useState('')
  const [editDerived, setEditDerived] = useState('')
  const [editSuffix, setEditSuffix] = useState('')
  const [editLevel, setEditLevel] = useState<CefrLevel>('B1')
  const [editAffixType, setEditAffixType] = useState<'suffix' | 'prefix'>('suffix')

  // Build hidden set for lookups
  const hiddenSet = useMemo(
    () => new Set(overrides.hidden.map((h) => `${h.root}|${h.derived}|${h.suffix}`)),
    [overrides.hidden]
  )

  // Curated set for lookups
  const curatedSet = useMemo(
    () => new Set(overrides.curated || []),
    [overrides.curated]
  )

  // Level overrides map
  const levelOverrides = overrides.levelOverrides || {}

  // Combine base entries + user-added entries
  const combinedEntries = useMemo(() => {
    const added: FamilyEntry[] = overrides.added.map((a) => ({
      root: a.root,
      derived: a.derived,
      suffix: a.suffix,
      level: a.level,
      source: 'oxford' as const,
      affixType: a.affixType || 'suffix',
    }))
    return [...allEntries, ...added]
  }, [allEntries, overrides.added])

  // All unique affixes for filter dropdown
  const allAffixes = useMemo(() => {
    const set = new Set(combinedEntries.map((e) => e.suffix))
    return Array.from(set).sort()
  }, [combinedEntries])

  // Filter and sort
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    let result = combinedEntries.filter((e) => {
      const key = `${e.root}|${e.derived}|${e.suffix}`
      const isHidden = hiddenSet.has(key)

      if (hiddenFilter === 'visible' && isHidden) return false
      if (hiddenFilter === 'hidden' && !isHidden) return false

      if (q && !e.root.includes(q) && !e.derived.includes(q) && !e.suffix.includes(q)) {
        return false
      }
      if (suffixFilter && e.suffix !== suffixFilter) return false
      if (levelFilter && e.level !== levelFilter) return false
      if (sourceFilter && e.source !== sourceFilter) return false
      if (affixTypeFilter && e.affixType !== affixTypeFilter) return false
      return true
    })

    result.sort((a, b) => {
      const aVal = a[sortField]
      const bVal = b[sortField]
      const cmp = aVal.localeCompare(bVal)
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [combinedEntries, search, suffixFilter, levelFilter, sourceFilter, affixTypeFilter, hiddenFilter, hiddenSet, sortField, sortDir])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const pageEntries = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  function persist(next: EditorOverrides) {
    setOverrides(next)
    saveEditorOverrides(next)
  }

  function markCurated(e: FamilyEntry): string[] {
    const key = `${e.root}|${e.derived}|${e.suffix}`
    const curated = new Set(overrides.curated || [])
    curated.add(key)
    return Array.from(curated)
  }

  function hideEntry(e: FamilyEntry) {
    persist({
      ...overrides,
      hidden: [...overrides.hidden, { root: e.root, derived: e.derived, suffix: e.suffix }],
      curated: markCurated(e),
    })
  }

  function unhideEntry(e: FamilyEntry) {
    persist({
      ...overrides,
      hidden: overrides.hidden.filter(
        (h) => !(h.root === e.root && h.derived === e.derived && h.suffix === e.suffix)
      ),
      curated: markCurated(e),
    })
  }

  function removeAdded(e: FamilyEntry) {
    persist({
      ...overrides,
      added: overrides.added.filter(
        (a) => !(a.root === e.root && a.derived === e.derived && a.suffix === e.suffix)
      ),
    })
  }

  function changeLevel(e: FamilyEntry, newLevel: CefrLevel) {
    const key = `${e.root}|${e.derived}|${e.suffix}`
    const nextOverrides = { ...overrides, levelOverrides: { ...levelOverrides } }
    nextOverrides.levelOverrides[key] = newLevel
    persist(nextOverrides)
  }

  function hasLevelOverride(e: FamilyEntry): boolean {
    const key = `${e.root}|${e.derived}|${e.suffix}`
    return key in levelOverrides
  }

  function resetLevel(e: FamilyEntry) {
    const key = `${e.root}|${e.derived}|${e.suffix}`
    const nextOverrides = { ...overrides, levelOverrides: { ...levelOverrides } }
    delete nextOverrides.levelOverrides[key]
    persist(nextOverrides)
  }

  function addEntry() {
    if (!newRoot.trim() || !newDerived.trim() || !newSuffix.trim()) return
    const entry = {
      root: newRoot.trim().toLowerCase(),
      derived: newDerived.trim().toLowerCase(),
      suffix: newSuffix.trim().toLowerCase().replace(/^-/, ''),
      level: newLevel,
      affixType: newAffixType,
    }
    persist({ ...overrides, added: [...overrides.added, entry] })
    setNewRoot('')
    setNewDerived('')
    setNewSuffix('')
    setShowAddForm(false)
  }

  function isUserAdded(e: FamilyEntry): boolean {
    return overrides.added.some(
      (a) => a.root === e.root && a.derived === e.derived && a.suffix === e.suffix
    )
  }

  function startEdit(e: FamilyEntry) {
    const key = `${e.root}|${e.derived}|${e.suffix}`
    setEditingKey(key)
    setEditRoot(e.root)
    setEditDerived(e.derived)
    setEditSuffix(e.suffix)
    setEditLevel(e.level)
    setEditAffixType(e.affixType)
  }

  function cancelEdit() {
    setEditingKey(null)
  }

  function saveEdit(original: FamilyEntry) {
    const root = editRoot.trim().toLowerCase()
    const derived = editDerived.trim().toLowerCase()
    const suffix = editSuffix.trim().toLowerCase().replace(/^-/, '')
    if (!root || !derived || !suffix) return

    const originalKey = `${original.root}|${original.derived}|${original.suffix}`

    if (isUserAdded(original)) {
      // Update the existing custom entry in-place
      persist({
        ...overrides,
        added: overrides.added.map((a) =>
          a.root === original.root && a.derived === original.derived && a.suffix === original.suffix
            ? { root, derived, suffix, level: editLevel, affixType: editAffixType }
            : a
        ),
      })
    } else {
      // Hide the original, add the corrected version, mark as curated
      const curated = new Set(overrides.curated || [])
      curated.add(originalKey)
      persist({
        ...overrides,
        hidden: [...overrides.hidden, { root: original.root, derived: original.derived, suffix: original.suffix }],
        added: [...overrides.added, { root, derived, suffix, level: editLevel, affixType: editAffixType }],
        curated: Array.from(curated),
      })
    }

    setEditingKey(null)
  }

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('asc')
    }
    setPage(0)
  }

  const sortArrow = (field: SortField) =>
    sortField === field ? (sortDir === 'asc' ? ' \u25B2' : ' \u25BC') : ''

  const levelOverrideCount = Object.keys(levelOverrides).length

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 font-medium transition-colors"
          >
            Back to Game
          </button>
          <h1 className="text-2xl font-bold text-gray-800">Word Family Editor</h1>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <span>{combinedEntries.length} total</span>
          <span>|</span>
          <span>{overrides.hidden.length} hidden</span>
          <span>|</span>
          <span>{(overrides.curated || []).length} curated</span>
          <span>|</span>
          <span>{levelOverrideCount} level edits</span>
          <span>|</span>
          <span>{overrides.added.length} custom</span>
          <span>|</span>
          <button
            onClick={() => {
              const json = exportOverrides()
              const blob = new Blob([json], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = `word-family-overrides-${new Date().toISOString().slice(0, 10)}.json`
              a.click()
              URL.revokeObjectURL(url)
            }}
            className="text-blue-500 hover:text-blue-700 underline underline-offset-2"
          >
            Export
          </button>
          <button
            onClick={() => {
              const input = document.createElement('input')
              input.type = 'file'
              input.accept = '.json'
              input.onchange = () => {
                const file = input.files?.[0]
                if (!file) return
                const reader = new FileReader()
                reader.onload = () => {
                  try {
                    const imported = importOverrides(reader.result as string)
                    setOverrides(imported)
                  } catch {
                    alert('Invalid backup file. Please select a valid JSON export.')
                  }
                }
                reader.readAsText(file)
              }
              input.click()
            }}
            className="text-blue-500 hover:text-blue-700 underline underline-offset-2"
          >
            Import
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex flex-wrap items-center gap-3 shrink-0">
        <input
          type="text"
          placeholder="Search root, derived, or affix..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0) }}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-64 focus:border-blue-500 focus:outline-none"
        />

        <select
          value={suffixFilter}
          onChange={(e) => { setSuffixFilter(e.target.value); setPage(0) }}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:border-blue-500 focus:outline-none"
        >
          <option value="">All affixes</option>
          {allAffixes.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={levelFilter}
          onChange={(e) => { setLevelFilter(e.target.value as CefrLevel | ''); setPage(0) }}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:border-blue-500 focus:outline-none"
        >
          <option value="">All levels</option>
          {CEFR_ORDER.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => { setSourceFilter(e.target.value as 'oxford' | 'bnc-coca' | ''); setPage(0) }}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:border-blue-500 focus:outline-none"
        >
          <option value="">All sources</option>
          <option value="oxford">Oxford</option>
          <option value="bnc-coca">BNC/COCA</option>
        </select>

        <select
          value={affixTypeFilter}
          onChange={(e) => { setAffixTypeFilter(e.target.value as 'suffix' | 'prefix' | ''); setPage(0) }}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:border-blue-500 focus:outline-none"
        >
          <option value="">All types</option>
          <option value="suffix">Suffixes</option>
          <option value="prefix">Prefixes</option>
        </select>

        <select
          value={hiddenFilter}
          onChange={(e) => { setHiddenFilter(e.target.value as 'all' | 'visible' | 'hidden'); setPage(0) }}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:border-blue-500 focus:outline-none"
        >
          <option value="all">All entries</option>
          <option value="visible">Visible only</option>
          <option value="hidden">Hidden only</option>
        </select>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => {
              if (confirm('This will hide all BNC/COCA-only words and un-hide all Oxford 3000/5000 words. Continue?')) {
                const updated = hideNonOxfordEntries()
                setOverrides(updated)
              }
            }}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
          >
            Oxford Only
          </button>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
          >
            + Add Entry
          </button>
        </div>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="bg-green-50 border-b border-green-200 px-6 py-3 flex items-end gap-3 shrink-0">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Root word</label>
            <input
              type="text"
              value={newRoot}
              onChange={(e) => setNewRoot(e.target.value)}
              placeholder="e.g. accept"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-36 focus:border-green-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Derived word</label>
            <input
              type="text"
              value={newDerived}
              onChange={(e) => setNewDerived(e.target.value)}
              placeholder="e.g. acceptable"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-44 focus:border-green-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Affix</label>
            <input
              type="text"
              value={newSuffix}
              onChange={(e) => setNewSuffix(e.target.value)}
              placeholder="e.g. able"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-28 focus:border-green-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Level</label>
            <select
              value={newLevel}
              onChange={(e) => setNewLevel(e.target.value as CefrLevel)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:border-green-500 focus:outline-none"
            >
              {CEFR_ORDER.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Type</label>
            <select
              value={newAffixType}
              onChange={(e) => setNewAffixType(e.target.value as 'suffix' | 'prefix')}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:border-green-500 focus:outline-none"
            >
              <option value="suffix">Suffix</option>
              <option value="prefix">Prefix</option>
            </select>
          </div>
          <button
            onClick={addEntry}
            disabled={!newRoot.trim() || !newDerived.trim() || !newSuffix.trim()}
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            Save
          </button>
          <button
            onClick={() => setShowAddForm(false)}
            className="px-4 py-2 bg-gray-200 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-300 transition-colors"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Results count + pagination */}
      <div className="px-6 py-2 flex items-center justify-between text-sm text-gray-500 shrink-0">
        <span>{filtered.length} entries found</span>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              className="px-2 py-1 bg-gray-100 rounded disabled:opacity-30 hover:bg-gray-200"
            >
              Prev
            </button>
            <span>Page {page + 1} of {totalPages}</span>
            <button
              onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
              disabled={page >= totalPages - 1}
              className="px-2 py-1 bg-gray-100 rounded disabled:opacity-30 hover:bg-gray-200"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto px-6 pb-6">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 bg-gray-50 z-10">
            <tr>
              <th className="w-8 px-2 py-2 border-b border-gray-200" />
              <th
                onClick={() => handleSort('root')}
                className="text-left px-3 py-2 text-sm font-semibold text-gray-600 cursor-pointer hover:text-gray-900 border-b border-gray-200"
              >
                Root{sortArrow('root')}
              </th>
              <th
                onClick={() => handleSort('derived')}
                className="text-left px-3 py-2 text-sm font-semibold text-gray-600 cursor-pointer hover:text-gray-900 border-b border-gray-200"
              >
                Derived Word{sortArrow('derived')}
              </th>
              <th
                onClick={() => handleSort('suffix')}
                className="text-left px-3 py-2 text-sm font-semibold text-gray-600 cursor-pointer hover:text-gray-900 border-b border-gray-200"
              >
                Affix{sortArrow('suffix')}
              </th>
              <th
                onClick={() => handleSort('level')}
                className="text-left px-3 py-2 text-sm font-semibold text-gray-600 cursor-pointer hover:text-gray-900 border-b border-gray-200"
              >
                Level{sortArrow('level')}
              </th>
              <th
                onClick={() => handleSort('source')}
                className="text-left px-3 py-2 text-sm font-semibold text-gray-600 cursor-pointer hover:text-gray-900 border-b border-gray-200"
              >
                Source{sortArrow('source')}
              </th>
              <th className="text-right px-3 py-2 text-sm font-semibold text-gray-600 border-b border-gray-200">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {pageEntries.map((entry, i) => {
              const key = `${entry.root}|${entry.derived}|${entry.suffix}`
              const isHidden = hiddenSet.has(key)
              const isCurated = curatedSet.has(key)
              const isCustom = isUserAdded(entry)
              const isLevelEdited = hasLevelOverride(entry)
              const isEditing = editingKey === key

              if (isEditing) {
                return (
                  <tr key={`${key}-${i}`} className="border-b border-blue-200 bg-blue-50">
                    <td className="px-2 py-2" />
                    <td className="px-3 py-2">
                      <input
                        autoFocus
                        value={editRoot}
                        onChange={(e) => setEditRoot(e.target.value)}
                        placeholder="Root word"
                        className="w-full px-2 py-1 border border-blue-400 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={editDerived}
                        onChange={(e) => setEditDerived(e.target.value)}
                        placeholder="Derived word"
                        className="w-full px-2 py-1 border border-blue-400 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <select
                          value={editAffixType}
                          onChange={(e) => setEditAffixType(e.target.value as 'suffix' | 'prefix')}
                          className="px-1.5 py-1 border border-blue-400 rounded text-xs bg-white focus:outline-none"
                        >
                          <option value="suffix">-</option>
                          <option value="prefix">pre-</option>
                        </select>
                        <input
                          value={editSuffix}
                          onChange={(e) => setEditSuffix(e.target.value)}
                          placeholder="affix"
                          className="w-20 px-2 py-1 border border-blue-400 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={editLevel}
                        onChange={(e) => setEditLevel(e.target.value as CefrLevel)}
                        className={`px-1.5 py-0.5 rounded text-xs font-bold border cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-400 ${levelColors[editLevel] || 'bg-gray-100 text-gray-600 border-gray-300'}`}
                      >
                        {CEFR_ORDER.map((l) => (
                          <option key={l} value={l}>{l}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2 text-xs text-blue-400">editing</td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => saveEdit(entry)}
                          disabled={!editRoot.trim() || !editDerived.trim() || !editSuffix.trim()}
                          className="text-xs px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                        >
                          Save
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="text-xs px-2 py-1 bg-gray-200 text-gray-600 rounded hover:bg-gray-300 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              }

              return (
                <tr
                  key={`${key}-${i}`}
                  className={`border-b border-gray-100 transition-colors ${
                    isHidden
                      ? 'bg-gray-100/50'
                      : isCustom
                        ? 'bg-green-50 hover:bg-green-100/50'
                        : 'hover:bg-gray-50'
                  }`}
                >
                  {/* Status indicator */}
                  <td className="px-2 py-2 text-center">
                    <div className="flex items-center justify-center gap-0.5">
                      {isHidden && (
                        <span className="inline-block w-2 h-2 rounded-full bg-orange-400" title="Hidden from games" />
                      )}
                      {isCurated && (
                        <span className="text-teal-500 text-xs" title="Curated — protected from bulk actions">&#x2713;</span>
                      )}
                    </div>
                  </td>
                  <td className={`px-3 py-2 text-sm font-medium ${
                    isHidden ? 'text-gray-400 line-through' : 'text-gray-900'
                  }`}>
                    {entry.root}
                  </td>
                  <td className={`px-3 py-2 text-sm ${
                    isHidden ? 'text-gray-400 line-through' : 'text-gray-700'
                  }`}>
                    {entry.derived}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                      isHidden
                        ? 'bg-gray-200 text-gray-400'
                        : entry.affixType === 'prefix'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-blue-100 text-blue-700'
                    }`}>
                      {entry.affixType === 'prefix' ? `${entry.suffix}-` : `-${entry.suffix}`}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <select
                        value={entry.level}
                        onChange={(e) => changeLevel(entry, e.target.value as CefrLevel)}
                        className={`px-1.5 py-0.5 rounded text-xs font-bold border cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-400 ${
                          isHidden
                            ? 'bg-gray-200 text-gray-400 border-gray-300'
                            : levelColors[entry.level] || 'bg-gray-100 text-gray-600 border-gray-300'
                        }`}
                      >
                        {CEFR_ORDER.map((l) => (
                          <option key={l} value={l}>{l}</option>
                        ))}
                      </select>
                      {isLevelEdited && (
                        <button
                          onClick={() => resetLevel(entry)}
                          className="text-xs text-gray-400 hover:text-gray-600"
                          title="Reset to original level"
                        >
                          &#x21A9;
                        </button>
                      )}
                    </div>
                  </td>
                  <td className={`px-3 py-2 text-xs ${isHidden ? 'text-gray-300' : 'text-gray-400'}`}>
                    {isCustom ? 'custom' : entry.source}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {!isHidden && (
                        <button
                          onClick={() => startEdit(entry)}
                          className="text-xs px-2 py-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 transition-colors"
                        >
                          Edit
                        </button>
                      )}
                      {isCustom ? (
                        <button
                          onClick={() => removeAdded(entry)}
                          className="text-xs px-2 py-1 bg-red-100 text-red-600 rounded hover:bg-red-200 transition-colors"
                        >
                          Delete
                        </button>
                      ) : isHidden ? (
                        <button
                          onClick={() => unhideEntry(entry)}
                          className="text-xs px-2 py-1 bg-green-100 text-green-600 rounded hover:bg-green-200 transition-colors"
                        >
                          Restore
                        </button>
                      ) : (
                        <button
                          onClick={() => hideEntry(entry)}
                          className="text-xs px-2 py-1 bg-orange-100 text-orange-600 rounded hover:bg-orange-200 transition-colors"
                        >
                          Hide
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {pageEntries.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            No entries match your filters.
          </div>
        )}
      </div>
    </div>
  )
}
