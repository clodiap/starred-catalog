import { ArrowUpDown, ChevronDown, RotateCcw, Shuffle, SlidersHorizontal, X } from 'lucide-react'
import type { SortKey } from '../types'
import { NO_LIST, SORT_LABELS } from '../types'

type ToolbarProps = {
  count: number
  total: number
  sort: SortKey
  onSortChange: (sort: SortKey) => void
  onRandom: () => void
  onOpenFilters: () => void
  activeFilterCount: number
  hasFilters: boolean
  onClearAll: () => void
}

export function Toolbar({
  count,
  total,
  sort,
  onSortChange,
  onRandom,
  onOpenFilters,
  activeFilterCount,
  hasFilters,
  onClearAll,
}: ToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.06] pb-4">
      <div className="flex items-baseline gap-2">
        <h2 className="text-[13px] font-semibold tracking-tight text-white/80">Dépôts</h2>
        <span className="text-[11px] text-white/35 tabular-nums" aria-live="polite">
          {count.toLocaleString('fr-FR')}
          <span className="text-white/20"> / {total.toLocaleString('fr-FR')}</span>
        </span>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        {hasFilters && (
          <button
            type="button"
            onClick={onClearAll}
            className="mr-1 hidden items-center gap-1.5 text-[11px] font-medium text-white/40 transition hover:text-white/80 sm:flex"
          >
            <RotateCcw className="size-3" />
            Réinitialiser
          </button>
        )}

        <button
          type="button"
          onClick={onOpenFilters}
          className="relative flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-[11px] font-medium text-white/60 transition hover:border-white/20 hover:text-white lg:hidden"
        >
          <SlidersHorizontal className="size-3.5" />
          Filtres
          {activeFilterCount > 0 && (
            <span className="grid size-4 place-items-center rounded-full bg-accent text-[9px] font-bold text-canvas">
              {activeFilterCount}
            </span>
          )}
        </button>

        <label className="relative flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] pl-2.5 text-[11px] text-white/60 transition hover:border-white/20 hover:text-white">
          <ArrowUpDown className="size-3.5 text-white/40" />
          <span className="sr-only">Trier par</span>
          <select
            value={sort}
            onChange={(event) => onSortChange(event.target.value as SortKey)}
            className="h-full cursor-pointer appearance-none bg-transparent pr-7 pl-0.5 text-[11px] font-medium text-white/70 outline-none [&>option]:bg-panel [&>option]:text-white"
          >
            {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
              <option key={key} value={key}>
                {SORT_LABELS[key]}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 size-3 text-white/35" />
        </label>

        <button
          type="button"
          onClick={onRandom}
          className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-white/55 transition hover:border-white/20 hover:text-white sm:hidden"
          aria-label="Ouvrir un dépôt au hasard"
        >
          <Shuffle className="size-3.5" />
        </button>
      </div>
    </div>
  )
}

type ActiveFiltersProps = {
  query: string
  onClearQuery: () => void
  selected: Set<string>
  listNames: Map<string, string>
  onToggle: (slug: string) => void
}

export function ActiveFilters({
  query,
  onClearQuery,
  selected,
  listNames,
  onToggle,
}: ActiveFiltersProps) {
  if (!query && selected.size === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-3">
      <span className="mr-1 text-[10px] font-semibold tracking-[0.12em] text-white/30 uppercase">
        Filtres
      </span>

      {query && (
        <button
          type="button"
          onClick={onClearQuery}
          className="group flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/10 py-1 pr-1.5 pl-2.5 text-[11px] text-accent/90 transition hover:bg-accent/15"
        >
          « {query} »
          <X className="size-3 text-accent/50 transition group-hover:text-accent" />
        </button>
      )}

      {[...selected].map((slug) => (
        <button
          key={slug}
          type="button"
          onClick={() => onToggle(slug)}
          className="group flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] py-1 pr-1.5 pl-2.5 text-[11px] text-white/65 transition hover:bg-white/[0.08] hover:text-white"
        >
          {slug === NO_LIST ? 'Sans liste' : (listNames.get(slug) ?? slug)}
          <X className="size-3 text-white/30 transition group-hover:text-white/80" />
        </button>
      ))}
    </div>
  )
}
