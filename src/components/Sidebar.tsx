import {
  CalendarClock,
  Check,
  Folder,
  Inbox,
  Layers3,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'
import type { RepoList } from '../types'
import { NO_LIST } from '../types'
import { shortDate } from '../lib/format'

type SidebarProps = {
  lists: RepoList[]
  selected: Set<string>
  onToggle: (slug: string) => void
  onClear: () => void
  totalStars: number
  noListCount: number
  languageCount: number
  syncedAt: string
  onClose?: () => void
}

function Count({ value }: { value: number }) {
  return (
    <span className="ml-auto rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] leading-none text-white/45 tabular-nums">
      {value.toLocaleString('fr-FR')}
    </span>
  )
}

export function Sidebar({
  lists,
  selected,
  onToggle,
  onClear,
  totalStars,
  noListCount,
  languageCount,
  syncedAt,
  onClose,
}: SidebarProps) {
  const allActive = selected.size === 0

  return (
    <div className="flex h-full flex-col">
      <div className="mb-5 flex items-center justify-between lg:hidden">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Layers3 className="size-4 text-accent" />
          Filtres
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-8 place-items-center rounded-lg border border-white/10 text-white/60 transition hover:bg-white/10 hover:text-white"
          aria-label="Fermer les filtres"
        >
          <X className="size-4" />
        </button>
      </div>

      <nav aria-label="Filtres par liste">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[10px] font-semibold tracking-[0.16em] text-white/35 uppercase">
            Explorer
          </span>
          {!allActive && (
            <button
              type="button"
              onClick={onClear}
              className="flex items-center gap-1 text-[10px] font-medium text-accent/80 transition hover:text-accent"
            >
              <RotateCcw className="size-3" />
              Reset
            </button>
          )}
        </div>

        <div className="space-y-0.5">
          <button
            type="button"
            onClick={onClear}
            aria-pressed={allActive}
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition ${
              allActive
                ? 'bg-white/[0.08] font-medium text-white'
                : 'text-white/60 hover:bg-white/[0.04] hover:text-white/90'
            }`}
          >
            <Sparkles className={`size-4 ${allActive ? 'text-accent' : 'text-white/35'}`} />
            Toutes les étoiles
            <Count value={totalStars} />
          </button>

          <button
            type="button"
            onClick={() => onToggle(NO_LIST)}
            aria-pressed={selected.has(NO_LIST)}
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition ${
              selected.has(NO_LIST)
                ? 'bg-white/[0.08] font-medium text-white'
                : 'text-white/60 hover:bg-white/[0.04] hover:text-white/90'
            }`}
          >
            <Inbox
              className={`size-4 ${selected.has(NO_LIST) ? 'text-accent' : 'text-white/35'}`}
            />
            Sans liste
            <Count value={noListCount} />
          </button>
        </div>
      </nav>

      <div className="mt-6">
        <div className="mb-2 flex items-center gap-2 px-2">
          <span className="text-[10px] font-semibold tracking-[0.16em] text-white/35 uppercase">
            Listes GitHub
          </span>
          <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9px] leading-none text-white/40">
            {lists.length}
          </span>
        </div>

        {lists.length === 0 ? (
          <p className="rounded-lg border border-dashed border-white/10 px-3 py-4 text-xs leading-relaxed text-white/40">
            Aucune liste publique. Crée des listes sur GitHub pour classer tes étoiles ici.
          </p>
        ) : (
          <div className="space-y-0.5">
            {lists.map((list) => {
              const active = selected.has(list.slug)
              return (
                <button
                  key={list.slug}
                  type="button"
                  onClick={() => onToggle(list.slug)}
                  aria-pressed={active}
                  className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition ${
                    active
                      ? 'bg-white/[0.08] font-medium text-white'
                      : 'text-white/60 hover:bg-white/[0.04] hover:text-white/90'
                  }`}
                  title={list.description ?? list.name}
                >
                  <span
                    className={`grid size-4 shrink-0 place-items-center rounded-[5px] border transition ${
                      active
                        ? 'border-accent/60 bg-accent/20 text-accent'
                        : 'border-white/15 text-transparent group-hover:border-white/25'
                    }`}
                  >
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  <Folder
                    className={`size-3.5 shrink-0 ${active ? 'text-accent' : 'text-white/30'}`}
                  />
                  <span className="truncate">{list.name}</span>
                  <Count value={list.count} />
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="mt-auto pt-6">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-medium text-white/50">
            <CalendarClock className="size-3.5 text-accent/70" />
            Synchronisé {shortDate(syncedAt)}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-white/35">
            <span>
              <strong className="font-semibold text-white/70">
                {totalStars.toLocaleString('fr-FR')}
              </strong>{' '}
              dépôts
            </span>
            <span>
              <strong className="font-semibold text-white/70">{languageCount}</strong> langages
            </span>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-white/25">
            Données issues de l’API GraphQL de GitHub.
          </p>
        </div>
      </div>
    </div>
  )
}
