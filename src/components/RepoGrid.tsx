import { SearchX, SlidersHorizontal } from 'lucide-react'
import type { Repo } from '../types'
import { RepoCard } from './RepoCard'

type RepoGridProps = {
  repos: Repo[]
  listNames: Map<string, string>
  onReset: () => void
  hasFilters: boolean
}

export function RepoGrid({ repos, listNames, onReset, hasFilters }: RepoGridProps) {
  if (repos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 py-24 text-center">
        <span className="grid size-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
          {hasFilters ? (
            <SearchX className="size-6 text-white/35" />
          ) : (
            <SlidersHorizontal className="size-6 text-white/35" />
          )}
        </span>
        <h3 className="mt-4 text-sm font-semibold text-white/80">Aucun dépôt ne correspond</h3>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-white/40">
          {hasFilters
            ? 'Essaie un autre mot-clé ou retire un filtre pour élargir la sélection.'
            : 'Aucune étoile pour le moment. Synchronise ton compte GitHub pour remplir le catalogue.'}
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={onReset}
            className="mt-5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            Réinitialiser les filtres
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {repos.map((repo, index) => (
        <RepoCard key={repo.id} repo={repo} listNames={listNames} index={index} />
      ))}
    </div>
  )
}

export function RepoGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 9 }, (_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.015]"
        >
          <div className="skeleton aspect-[1200/630]" />
          <div className="space-y-3 p-4">
            <div className="skeleton h-3 w-1/3 rounded" />
            <div className="skeleton h-4 w-2/3 rounded" />
            <div className="skeleton h-3 w-full rounded" />
            <div className="skeleton h-3 w-4/5 rounded" />
            <div className="flex gap-2 pt-2">
              <div className="skeleton h-3 w-16 rounded" />
              <div className="skeleton h-3 w-10 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
