import { useState } from 'react'
import { Archive, ArrowUpRight, Clock3, GitFork, Star } from 'lucide-react'
import type { Repo } from '../types'
import { compactNumber, fullNumber, initials, timeAgo } from '../lib/format'

type RepoCardProps = {
  repo: Repo
  listNames: Map<string, string>
  index: number
}

const FALLBACK_BG = 'linear-gradient(135deg, #181b26 0%, #0c0e14 100%)'

export function RepoCard({ repo, listNames, index }: RepoCardProps) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  const languageColor = repo.languageColor || '#8b95a5'
  const imageUrl =
    repo.openGraphImageUrl ||
    `https://opengraph.githubassets.com/1/${repo.nameWithOwner}`

  const names = repo.lists.map((slug) => listNames.get(slug)).filter(Boolean) as string[]
  const visibleLists = names.slice(0, 2)
  const extraLists = names.length - visibleLists.length

  return (
    <a
      href={repo.url}
      target="_blank"
      rel="noreferrer"
      aria-label={`${repo.nameWithOwner} sur GitHub`}
      className="group animate-rise relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.018] shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset] transition duration-300 hover:-translate-y-0.5 hover:border-accent/25 hover:bg-white/[0.032] hover:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.9)]"
      style={{ animationDelay: `${Math.min(index * 18, 360)}ms` }}
    >
      <div
        className="relative aspect-[1200/630] overflow-hidden border-b border-white/[0.06]"
        style={{
          background: `radial-gradient(120% 120% at 20% 0%, ${languageColor}26, transparent 55%), ${FALLBACK_BG}`,
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="grid size-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-lg font-semibold tracking-tight text-white/80 shadow-2xl backdrop-blur"
            style={{ boxShadow: `0 0 60px -12px ${languageColor}80` }}
          >
            {initials(repo.name)}
          </div>
        </div>

        {!failed && (
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.025] ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d13] via-transparent to-black/5" />

        <div className="absolute top-2.5 left-2.5 flex max-w-[80%] flex-wrap items-center gap-1">
          {visibleLists.map((name) => (
            <span
              key={name}
              className="rounded-md border border-white/10 bg-black/45 px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.08em] text-white/70 uppercase backdrop-blur-md"
            >
              {name}
            </span>
          ))}
          {extraLists > 0 && (
            <span className="rounded-md border border-white/10 bg-black/45 px-1.5 py-0.5 text-[9px] font-semibold text-white/60 backdrop-blur-md">
              +{extraLists}
            </span>
          )}
          {repo.isArchived && (
            <span className="flex items-center gap-1 rounded-md border border-amber-400/20 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold text-amber-200/90 backdrop-blur-md">
              <Archive className="size-2.5" />
              archivé
            </span>
          )}
        </div>

        <span className="absolute top-2.5 right-2.5 grid size-7 place-items-center rounded-lg border border-white/10 bg-black/40 text-white/70 opacity-0 backdrop-blur-md transition group-hover:opacity-100">
          <ArrowUpRight className="size-3.5" />
        </span>

        <span
          className="absolute inset-x-0 bottom-0 h-px opacity-60"
          style={{
            background: `linear-gradient(90deg, transparent, ${languageColor}90, transparent)`,
          }}
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-white/40">
          <img
            src={repo.ownerAvatarUrl}
            alt=""
            loading="lazy"
            className="size-4 rounded-full ring-1 ring-white/10"
          />
          <span className="truncate">{repo.owner}</span>
          <span className="text-white/20">·</span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <Clock3 className="size-3" />
            {timeAgo(repo.starredAt)}
          </span>
        </div>

        <h3 className="mt-2 truncate text-[15px] font-semibold tracking-tight text-white/90 transition group-hover:text-white">
          {repo.name}
        </h3>

        <p className="mt-1 line-clamp-2 min-h-[2.6em] text-[12.5px] leading-[1.4] text-white/45">
          {repo.description || 'Aucune description.'}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-x-3.5 gap-y-1.5 pt-4 text-[11px] text-white/40">
          {repo.language && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2 rounded-full ring-2 ring-white/[0.06]"
                style={{ backgroundColor: languageColor }}
              />
              {repo.language}
            </span>
          )}
          <span
            className="inline-flex items-center gap-1"
            title={`${fullNumber(repo.stars)} étoiles`}
          >
            <Star className="size-3" />
            {compactNumber(repo.stars)}
          </span>
          {repo.forks > 0 && (
            <span
              className="inline-flex items-center gap-1"
              title={`${fullNumber(repo.forks)} forks`}
            >
              <GitFork className="size-3" />
              {compactNumber(repo.forks)}
            </span>
          )}
          <span className="ml-auto text-[10px] text-white/30">
            maj {timeAgo(repo.updatedAt)}
          </span>
        </div>

        {repo.topics.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1 overflow-hidden">
            {repo.topics.slice(0, 3).map((topic) => (
              <span
                key={topic}
                className="max-w-32 truncate rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-white/35"
              >
                #{topic}
              </span>
            ))}
          </div>
        )}
      </div>
    </a>
  )
}
