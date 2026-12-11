import type { ReactNode } from 'react'
import { CalendarClock, FolderOpen, Languages, Star } from 'lucide-react'
import type { Catalog } from '../types'
import { shortDate } from '../lib/format'

type HeroProps = {
  catalog: Catalog
  languageCount: number
}

function Stat({
  value,
  label,
  icon,
}: {
  value: string
  label: string
  icon: ReactNode
}) {
  return (
    <div className="bg-canvas px-4 py-3.5">
      <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.1em] text-white/35 uppercase">
        {icon}
        {label}
      </div>
      <div className="mt-1.5 font-mono text-xl font-semibold tracking-tight text-white/90 tabular-nums">
        {value}
      </div>
    </div>
  )
}

export function Hero({ catalog, languageCount }: HeroProps) {
  return (
    <section className="flex flex-col gap-8 py-10 lg:flex-row lg:items-end lg:justify-between lg:py-14">
      <div className="max-w-2xl">
        <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.24em] text-accent/70 uppercase">
          <span className="size-1.5 rounded-full bg-accent shadow-[0_0_12px_2px_rgba(167,139,250,0.55)]" />
          Collection personnelle
        </div>

        <h1 className="mt-4 text-[2.1rem] leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
          Tes étoiles GitHub,
          <br className="hidden sm:block" />{' '}
          <span className="bg-gradient-to-r from-accent via-fuchsia-300 to-cyan bg-clip-text text-transparent">
            enfin explorables.
          </span>
        </h1>

        <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-white/45 sm:text-sm">
          {catalog.viewer ? (
            <>
              Les dépôts mis en favori par{' '}
              <span className="font-medium text-white/70">@{catalog.viewer.login}</span>, rangés
              dans {catalog.lists.length} liste{catalog.lists.length > 1 ? 's' : ''}. Cherche,
              filtre, trie — et laisse-toi surprendre.
            </>
          ) : (
            <>
              Un catalogue de {catalog.totalStars} dépôts mis en favori, classés par listes.
              Cherche, filtre et explore.
            </>
          )}
        </p>
      </div>

      <div className="lg:w-[380px]">
        <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06]">
          <Stat
            value={catalog.totalStars.toLocaleString('fr-FR')}
            label="Dépôts"
            icon={<Star className="size-3" />}
          />
          <Stat
            value={String(catalog.lists.length)}
            label="Listes"
            icon={<FolderOpen className="size-3" />}
          />
          <Stat
            value={String(languageCount)}
            label="Langages"
            icon={<Languages className="size-3" />}
          />
        </dl>
        <div className="mt-2 flex items-center gap-1.5 px-1 text-[10px] text-white/30">
          <CalendarClock className="size-3" />
          Dernière synchronisation&nbsp;: {shortDate(catalog.syncedAt)}
        </div>
      </div>
    </section>
  )
}
