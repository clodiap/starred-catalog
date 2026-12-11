import type { RefObject } from 'react'
import { Search, Shuffle, SlidersHorizontal, Star, X } from 'lucide-react'
import type { Catalog } from '../types'
import { GitHubIcon } from './GitHubIcon'

type HeaderProps = {
  query: string
  onQueryChange: (value: string) => void
  onRandom: () => void
  onOpenFilters: () => void
  activeFilterCount: number
  viewer: Catalog['viewer']
  searchRef: RefObject<HTMLInputElement | null>
}

function SearchInput({
  query,
  onQueryChange,
  searchRef,
  className = '',
}: {
  query: string
  onQueryChange: (value: string) => void
  searchRef: RefObject<HTMLInputElement | null>
  className?: string
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/35" />
      <input
        ref={searchRef}
        type="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Rechercher un dépôt, un langage, un topic…"
        aria-label="Rechercher dans les dépôts"
        className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] pr-16 pl-10 text-sm text-white placeholder:text-white/35 transition outline-none hover:border-white/15 focus:border-accent/50 focus:bg-white/[0.06] focus:ring-4 focus:ring-accent/10 [&::-webkit-search-cancel-button]:hidden"
      />
      <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1">
        {query ? (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="Effacer la recherche"
            className="grid size-6 place-items-center rounded-md text-white/40 transition hover:bg-white/10 hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        ) : (
          <kbd className="hidden rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-sans text-[10px] font-medium text-white/35 sm:block">
            /
          </kbd>
        )}
      </div>
    </div>
  )
}

export function Header({
  query,
  onQueryChange,
  onRandom,
  onOpenFilters,
  activeFilterCount,
  viewer,
  searchRef,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-3 px-4 lg:px-8">
        <a href={import.meta.env.BASE_URL} className="group flex shrink-0 items-center gap-2.5">
          <span className="relative grid size-9 place-items-center rounded-xl bg-gradient-to-br from-accent-strong to-fuchsia-500 shadow-[0_0_24px_-6px_rgba(139,92,246,0.9)] transition group-hover:scale-105">
            <Star className="size-[18px] fill-white/90 text-white" />
          </span>
          <span className="block">
            <span className="block text-[15px] leading-none font-semibold tracking-tight">
              Starred
            </span>
            <span className="mt-1 block text-[10px] leading-none font-medium tracking-[0.18em] text-white/35 uppercase">
              catalog
            </span>
          </span>
        </a>

        <div className="mx-auto hidden w-full max-w-2xl px-4 md:block">
          <SearchInput query={query} onQueryChange={onQueryChange} searchRef={searchRef} />
        </div>

        <div className="ml-auto flex items-center gap-1.5 md:ml-0">
          <button
            type="button"
            onClick={onOpenFilters}
            className="relative grid size-9 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-white/60 transition hover:border-white/20 hover:text-white lg:hidden"
            aria-label="Ouvrir les filtres"
          >
            <SlidersHorizontal className="size-4" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-accent text-[9px] font-bold text-canvas">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onRandom}
            className="hidden h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs font-medium text-white/65 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white sm:flex"
          >
            <Shuffle className="size-3.5" />
            Au hasard
          </button>

          {viewer ? (
            <a
              href={`https://github.com/${viewer.login}`}
              target="_blank"
              rel="noreferrer"
              className="flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] pr-2.5 pl-1.5 text-xs font-medium text-white/65 transition hover:border-white/20 hover:text-white"
            >
              <img
                src={viewer.avatarUrl}
                alt=""
                className="size-6 rounded-md ring-1 ring-white/10"
                loading="lazy"
              />
              <span className="hidden max-w-28 truncate sm:block">@{viewer.login}</span>
            </a>
          ) : (
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="grid size-9 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-white/60 transition hover:border-white/20 hover:text-white"
              aria-label="GitHub"
            >
              <GitHubIcon className="size-4" />
            </a>
          )}
        </div>
      </div>

      <div className="px-4 pb-3 md:hidden">
        <SearchInput query={query} onQueryChange={onQueryChange} searchRef={searchRef} />
      </div>
    </header>
  )
}
