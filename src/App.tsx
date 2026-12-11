import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, CalendarClock, RefreshCw, Sparkles } from 'lucide-react'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { Sidebar } from './components/Sidebar'
import { Toolbar, ActiveFilters } from './components/Toolbar'
import { RepoGrid, RepoGridSkeleton } from './components/RepoGrid'
import { loadCatalog } from './lib/data'
import { buildSearchIndex } from './lib/search'
import { sortRepos } from './lib/sort'
import { shortDate } from './lib/format'
import type { Catalog, SortKey } from './types'
import { NO_LIST, SORT_LABELS } from './types'

function readInitialParams() {
  const params = new URLSearchParams(window.location.search)
  const rawSort = params.get('sort')
  return {
    query: params.get('q') ?? '',
    lists: new Set(
      (params.get('lists') ?? '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
    ),
    sort:
      rawSort && rawSort in SORT_LABELS ? (rawSort as SortKey) : ('starred' as SortKey),
  }
}

function LoadingState() {
  return (
    <div>
      <div className="space-y-4 py-12">
        <div className="skeleton h-3 w-40 rounded" />
        <div className="skeleton h-10 w-full max-w-xl rounded-lg" />
        <div className="skeleton h-4 w-full max-w-md rounded" />
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[248px_minmax(0,1fr)]">
        <div className="hidden space-y-3 lg:block">
          <div className="skeleton h-8 w-full rounded-lg" />
          <div className="skeleton h-8 w-full rounded-lg" />
          <div className="skeleton h-8 w-4/5 rounded-lg" />
          <div className="skeleton h-8 w-3/4 rounded-lg" />
        </div>
        <div>
          <div className="skeleton mb-5 h-8 w-full rounded-lg" />
          <RepoGridSkeleton />
        </div>
      </div>
    </div>
  )
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mx-auto my-20 max-w-lg rounded-2xl border border-red-400/20 bg-red-400/[0.04] px-8 py-10 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-xl border border-red-400/20 bg-red-400/10">
        <AlertTriangle className="size-5 text-red-300/80" />
      </span>
      <h2 className="mt-4 text-sm font-semibold text-white/85">
        Impossible de charger le catalogue
      </h2>
      <p className="mt-2 text-xs leading-relaxed text-white/45">{message}</p>
      <p className="mt-3 text-[11px] leading-relaxed text-white/30">
        Vérifie que <code className="text-white/50">public/data/stars.json</code> existe et que
        le site est bien servi depuis GitHub Pages.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-6 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
      >
        <RefreshCw className="size-3.5" />
        Réessayer
      </button>
    </div>
  )
}

export default function App() {
  const initial = useMemo(readInitialParams, [])
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState(initial.query)
  const [selectedLists, setSelectedLists] = useState<Set<string>>(initial.lists)
  const [sort, setSort] = useState<SortKey>(initial.sort)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    loadCatalog()
      .then((data) => {
        if (!cancelled) {
          setCatalog(data)
          setLoading(false)
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Erreur inconnue')
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key !== '/') return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      event.preventDefault()
      searchRef.current?.focus()
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    if (!filtersOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFiltersOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', handler)
    }
  }, [filtersOpen])

  useEffect(() => {
    if (!catalog) return
    setSelectedLists((previous) => {
      if (previous.size === 0) return previous
      const valid = new Set([NO_LIST, ...catalog.lists.map((list) => list.slug)])
      const next = new Set([...previous].filter((slug) => valid.has(slug)))
      return next.size === previous.size ? previous : next
    })
  }, [catalog])

  useEffect(() => {
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (selectedLists.size > 0) params.set('lists', [...selectedLists].sort().join(','))
    if (sort !== 'starred') params.set('sort', sort)

    const search = params.toString()
    const next = `${window.location.pathname}${search ? `?${search}` : ''}`
    if (next !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, '', next)
    }
  }, [query, selectedLists, sort])

  const searchIndex = useMemo(
    () => buildSearchIndex(catalog?.repos ?? []),
    [catalog],
  )

  const searchIds = useMemo(() => {
    const trimmed = query.trim()
    if (!trimmed) return null
    try {
      return new Set(searchIndex.search(trimmed).map((result) => String(result.id)))
    } catch {
      return new Set<string>()
    }
  }, [query, searchIndex])

  const listCounts = useMemo(() => {
    const counts = new Map<string, number>()
    if (!catalog) return counts

    for (const list of catalog.lists) counts.set(list.slug, 0)
    let withoutList = 0

    for (const repo of catalog.repos) {
      if (repo.lists.length === 0) withoutList += 1
      for (const slug of repo.lists) {
        if (counts.has(slug)) counts.set(slug, (counts.get(slug) ?? 0) + 1)
      }
    }

    counts.set(NO_LIST, withoutList)
    return counts
  }, [catalog])

  const listsWithCounts = useMemo(
    () =>
      (catalog?.lists ?? []).map((list) => ({
        ...list,
        count: listCounts.get(list.slug) ?? list.count,
      })),
    [catalog, listCounts],
  )

  const listNames = useMemo(
    () => new Map((catalog?.lists ?? []).map((list) => [list.slug, list.name])),
    [catalog],
  )

  const languageCount = useMemo(
    () =>
      new Set(
        (catalog?.repos ?? []).map((repo) => repo.language).filter((value) => Boolean(value)),
      ).size,
    [catalog],
  )

  const filteredRepos = useMemo(() => {
    if (!catalog) return []
    let repos = catalog.repos

    if (selectedLists.size > 0) {
      const includeWithoutList = selectedLists.has(NO_LIST)
      repos = repos.filter(
        (repo) =>
          (includeWithoutList && repo.lists.length === 0) ||
          repo.lists.some((slug) => selectedLists.has(slug)),
      )
    }

    if (searchIds) {
      repos = repos.filter((repo) => searchIds.has(repo.id))
    }

    return sortRepos(repos, sort)
  }, [catalog, selectedLists, searchIds, sort])

  const hasFilters = query.trim().length > 0 || selectedLists.size > 0
  const activeFilterCount = selectedLists.size + (query.trim() ? 1 : 0)

  const toggleList = (slug: string) => {
    setSelectedLists((previous) => {
      const next = new Set(previous)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      return next
    })
  }

  const resetFilters = () => {
    setQuery('')
    setSelectedLists(new Set())
  }

  const openRandom = () => {
    if (filteredRepos.length === 0) return
    const repo = filteredRepos[Math.floor(Math.random() * filteredRepos.length)]
    window.open(repo.url, '_blank', 'noopener,noreferrer')
  }

  const sidebar = catalog ? (
    <Sidebar
      lists={listsWithCounts}
      selected={selectedLists}
      onToggle={toggleList}
      onClear={resetFilters}
      totalStars={catalog.totalStars}
      noListCount={listCounts.get(NO_LIST) ?? 0}
      languageCount={languageCount}
      syncedAt={catalog.syncedAt}
    />
  ) : null

  return (
    <div className="min-h-screen">
      <Header
        query={query}
        onQueryChange={setQuery}
        onRandom={openRandom}
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={activeFilterCount}
        viewer={catalog?.viewer ?? null}
        searchRef={searchRef}
      />

      <main className="mx-auto max-w-[1500px] px-4 pb-20 lg:px-8">
        {loading && <LoadingState />}

        {!loading && error && (
          <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
        )}

        {!loading && !error && catalog && (
          <>
            {catalog.demo && (
              <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-300/15 bg-amber-300/[0.045] px-4 py-3">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-amber-300/75" />
                <p className="text-[11.5px] leading-relaxed text-amber-100/60">
                  <strong className="font-semibold text-amber-100/85">
                    Mode démonstration.
                  </strong>{' '}
                  Les dépôts affichés sont fictifs. Ajoute le secret{' '}
                  <code className="rounded bg-black/20 px-1 py-0.5 text-amber-100/80">
                    STARS_TOKEN
                  </code>{' '}
                  puis lance{' '}
                  <code className="rounded bg-black/20 px-1 py-0.5 text-amber-100/80">
                    npm run sync
                  </code>{' '}
                  pour afficher tes propres étoiles.
                </p>
              </div>
            )}

            <Hero catalog={catalog} languageCount={languageCount} />

            <div className="grid items-start gap-8 lg:grid-cols-[248px_minmax(0,1fr)]">
              <aside className="hidden lg:block">
                <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-4">
                  {sidebar}
                </div>
              </aside>

              <section className="min-w-0">
                <Toolbar
                  count={filteredRepos.length}
                  total={catalog.totalStars}
                  sort={sort}
                  onSortChange={setSort}
                  onRandom={openRandom}
                  onOpenFilters={() => setFiltersOpen(true)}
                  activeFilterCount={activeFilterCount}
                  hasFilters={hasFilters}
                  onClearAll={resetFilters}
                />

                <ActiveFilters
                  query={query}
                  onClearQuery={() => setQuery('')}
                  selected={selectedLists}
                  listNames={listNames}
                  onToggle={toggleList}
                />

                <div className="mt-5">
                  <RepoGrid
                    repos={filteredRepos}
                    listNames={listNames}
                    onReset={resetFilters}
                    hasFilters={hasFilters}
                  />
                </div>
              </section>
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-2 px-4 py-6 text-[11px] text-white/30 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p>Construit avec React, Vite et l’API GraphQL de GitHub.</p>
          {catalog && (
            <p className="flex items-center gap-1.5">
              <CalendarClock className="size-3" />
              {catalog.totalStars.toLocaleString('fr-FR')} dépôts · synchronisé le{' '}
              {shortDate(catalog.syncedAt)}
            </p>
          )}
        </div>
      </footer>

      {filtersOpen && catalog && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filtres">
          <button
            type="button"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setFiltersOpen(false)}
            aria-label="Fermer les filtres"
          />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-xs flex-col border-r border-white/10 bg-[#0b0d13] shadow-2xl">
            <div className="flex-1 overflow-y-auto p-4">
              <Sidebar
                lists={listsWithCounts}
                selected={selectedLists}
                onToggle={toggleList}
                onClear={resetFilters}
                totalStars={catalog.totalStars}
                noListCount={listCounts.get(NO_LIST) ?? 0}
                languageCount={languageCount}
                syncedAt={catalog.syncedAt}
                onClose={() => setFiltersOpen(false)}
              />
            </div>
            <div className="border-t border-white/10 p-3">
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="w-full rounded-lg bg-accent py-2 text-xs font-semibold text-canvas transition hover:bg-accent/90"
              >
                Voir {filteredRepos.length.toLocaleString('fr-FR')} dépôt
                {filteredRepos.length > 1 ? 's' : ''}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
