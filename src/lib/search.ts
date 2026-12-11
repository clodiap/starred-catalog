import MiniSearch from 'minisearch'
import type { Repo } from '../types'

type SearchDocument = {
  id: string
  name: string
  nameWithOwner: string
  description: string
  topics: string
  language: string
  owner: string
}

export function buildSearchIndex(repos: Repo[]): MiniSearch<SearchDocument> {
  const index = new MiniSearch<SearchDocument>({
    fields: ['name', 'nameWithOwner', 'description', 'topics', 'language', 'owner'],
    storeFields: ['id'],
    searchOptions: {
      boost: { name: 3, nameWithOwner: 2, topics: 1.6 },
      prefix: true,
      fuzzy: 0.2,
      combineWith: 'AND',
    },
  })

  index.addAll(
    repos.map((repo) => ({
      id: repo.id,
      name: repo.name,
      nameWithOwner: repo.nameWithOwner,
      description: repo.description ?? '',
      topics: repo.topics.join(' '),
      language: repo.language ?? '',
      owner: repo.owner,
    })),
  )

  return index
}
