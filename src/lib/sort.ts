import type { Repo } from '../types'

export function sortRepos(repos: Repo[], sort: 'stars' | 'starred' | 'updated' | 'name'): Repo[] {
  const copy = [...repos]

  switch (sort) {
    case 'stars':
      return copy.sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name, 'fr'))
    case 'updated':
      return copy.sort(
        (a, b) => Date.parse(b.updatedAt || '') - Date.parse(a.updatedAt || ''),
      )
    case 'name':
      return copy.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
    case 'starred':
    default:
      return copy.sort((a, b) => {
        const diff = Date.parse(b.starredAt || '') - Date.parse(a.starredAt || '')
        return Number.isNaN(diff) ? 0 : diff
      })
  }
}
