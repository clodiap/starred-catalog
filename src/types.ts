export type Repo = {
  id: string
  nameWithOwner: string
  name: string
  owner: string
  ownerAvatarUrl: string
  description: string | null
  url: string
  homepageUrl: string | null
  stars: number
  forks: number
  language: string | null
  languageColor: string | null
  topics: string[]
  updatedAt: string
  pushedAt: string
  starredAt: string | null
  isArchived: boolean
  isFork: boolean
  openGraphImageUrl: string | null
  lists: string[]
}

export type RepoList = {
  id: string
  name: string
  slug: string
  description: string | null
  isPrivate: boolean
  count: number
}

export type Catalog = {
  syncedAt: string
  fingerprint?: string
  demo?: boolean
  viewer: {
    login: string
    avatarUrl: string
  } | null
  totalStars: number
  lists: RepoList[]
  repos: Repo[]
}

export type SortKey = 'stars' | 'starred' | 'updated' | 'name'

export const NO_LIST = '__none__'

export const SORT_LABELS: Record<SortKey, string> = {
  stars: 'Plus d’étoiles',
  starred: 'Ajoutés récemment',
  updated: 'Mis à jour récemment',
  name: 'Nom (A → Z)',
}
