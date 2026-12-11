#!/usr/bin/env node
/**
 * Synchronise les étoiles GitHub (et leurs listes) vers public/data/stars.json.
 *
 * Usage :
 *   STARS_TOKEN=ghp_xxx npm run sync
 *
 * Le token doit être un PAT « classic » avec le scope `read:user`
 * (les listes GitHub ne sont pas exposées par l'API REST).
 */

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const API_URL = 'https://api.github.com/graphql'
const TOKEN = process.env.STARS_TOKEN || process.env.GITHUB_TOKEN
const OUT_FILE = process.env.STARS_OUT || join(process.cwd(), 'public/data/stars.json')
const PAGE_SIZE = 100

const REPO_FRAGMENT = /* GraphQL */ `
  fragment RepoFields on Repository {
    id
    name
    nameWithOwner
    description
    url
    homepageUrl
    stargazerCount
    forkCount
    isArchived
    isFork
    isPrivate
    primaryLanguage {
      name
      color
    }
    repositoryTopics(first: 20) {
      nodes {
        topic {
          name
        }
      }
    }
    updatedAt
    pushedAt
    openGraphImageUrl
    owner {
      login
      avatarUrl
    }
  }
`

const VIEWER_QUERY = /* GraphQL */ `
  ${REPO_FRAGMENT}
  query Viewer($listCursor: String) {
    viewer {
      login
      avatarUrl
      lists(first: ${PAGE_SIZE}, after: $listCursor) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          id
          name
          slug
          description
          isPrivate
          items(first: ${PAGE_SIZE}) {
            pageInfo {
              hasNextPage
              endCursor
            }
            nodes {
              ...RepoFields
            }
          }
        }
      }
    }
  }
`

const LIST_ITEMS_QUERY = /* GraphQL */ `
  ${REPO_FRAGMENT}
  query ListItems($id: ID!, $cursor: String) {
    node(id: $id) {
      ... on UserList {
        items(first: ${PAGE_SIZE}, after: $cursor) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            ...RepoFields
          }
        }
      }
    }
  }
`

const STARS_QUERY = /* GraphQL */ `
  ${REPO_FRAGMENT}
  query StarredRepositories($cursor: String) {
    viewer {
      starredRepositories(
        first: ${PAGE_SIZE}
        after: $cursor
        orderBy: { field: STARRED_AT, direction: DESC }
      ) {
        pageInfo {
          hasNextPage
          endCursor
        }
        edges {
          starredAt
          node {
            ...RepoFields
          }
        }
      }
    }
  }
`

function fail(message) {
  console.error(`\n✖ ${message}\n`)
  process.exit(1)
}

async function graphql(query, variables = {}) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      Authorization: `bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': 'starred-catalog',
    },
    body: JSON.stringify({ query, variables }),
  })

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error(`Réponse GitHub illisible (HTTP ${response.status})`)
  }

  if (payload.errors?.length) {
    const details = payload.errors.map((error) => error.message).join(' · ')
    throw new Error(`GraphQL : ${details}`)
  }

  if (!response.ok) {
    throw new Error(`GitHub a répondu HTTP ${response.status}`)
  }

  return payload.data
}

function toRepo(node, starredAt) {
  return {
    id: node.id,
    nameWithOwner: node.nameWithOwner,
    name: node.name,
    owner: node.owner.login,
    ownerAvatarUrl: node.owner.avatarUrl,
    description: node.description,
    url: node.url,
    homepageUrl: node.homepageUrl,
    stars: node.stargazerCount,
    forks: node.forkCount,
    language: node.primaryLanguage?.name ?? null,
    languageColor: node.primaryLanguage?.color ?? null,
    topics: node.repositoryTopics.nodes.map((entry) => entry.topic.name),
    updatedAt: node.updatedAt,
    pushedAt: node.pushedAt,
    starredAt: starredAt ?? null,
    isArchived: node.isArchived,
    isFork: node.isFork,
    openGraphImageUrl: node.openGraphImageUrl,
    lists: [],
  }
}

async function fetchLists() {
  const lists = []
  let viewer = null
  let cursor = null

  do {
    const data = await graphql(VIEWER_QUERY, { listCursor: cursor })
    viewer = data.viewer
    lists.push(...data.viewer.lists.nodes)
    cursor = data.viewer.lists.pageInfo.hasNextPage
      ? data.viewer.lists.pageInfo.endCursor
      : null
  } while (cursor)

  return { lists, viewer }
}

async function fetchCompleteListItems(list) {
  const items = [...list.items.nodes]
  let cursor = list.items.pageInfo.hasNextPage ? list.items.pageInfo.endCursor : null

  while (cursor) {
    const data = await graphql(LIST_ITEMS_QUERY, { id: list.id, cursor })
    const connection = data.node?.items
    if (!connection) break
    items.push(...connection.nodes)
    cursor = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null
  }

  return items
}

async function fetchAllStars() {
  const stars = []
  let cursor = null

  do {
    const data = await graphql(STARS_QUERY, { cursor })
    const connection = data.viewer.starredRepositories
    stars.push(...connection.edges)
    cursor = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null
  } while (cursor)

  return stars
}

async function main() {
  if (!TOKEN) {
    fail(
      'Token manquant. Définis STARS_TOKEN (PAT classic avec le scope read:user) avant de lancer la synchronisation.',
    )
  }

  const startedAt = Date.now()
  console.log('→ Lecture du compte et des listes GitHub…')

  const { lists, viewer } = await fetchLists()

  const publicLists = lists.filter((list) => !list.isPrivate)
  const membership = new Map()
  const itemsByList = new Map()

  for (const list of publicLists) {
    const items = await fetchCompleteListItems(list)
    itemsByList.set(list.slug, items)
    for (const repo of items) {
      if (repo.isPrivate) continue
      const existing = membership.get(repo.nameWithOwner) ?? []
      if (!existing.includes(list.slug)) existing.push(list.slug)
      membership.set(repo.nameWithOwner, existing)
    }
  }

  console.log(`→ ${publicLists.length} liste(s) publique(s). Lecture des étoiles…`)

  const stars = await fetchAllStars()
  const repos = new Map()

  for (const edge of stars) {
    if (edge.node.isPrivate) continue
    repos.set(edge.node.nameWithOwner, toRepo(edge.node, edge.starredAt))
  }

  for (const list of publicLists) {
    for (const node of itemsByList.get(list.slug) ?? []) {
      if (node.isPrivate || repos.has(node.nameWithOwner)) continue
      repos.set(node.nameWithOwner, toRepo(node, null))
    }
  }

  for (const repo of repos.values()) {
    repo.lists = membership.get(repo.nameWithOwner) ?? []
  }

  const listCounts = new Map()
  for (const repo of repos.values()) {
    for (const slug of repo.lists) {
      listCounts.set(slug, (listCounts.get(slug) ?? 0) + 1)
    }
  }

  const catalog = {
    syncedAt: new Date().toISOString(),
    viewer: viewer ? { login: viewer.login, avatarUrl: viewer.avatarUrl } : null,
    totalStars: repos.size,
    lists: publicLists.map((list) => ({
      id: list.id,
      name: list.name,
      slug: list.slug,
      description: list.description,
      isPrivate: false,
      count: listCounts.get(list.slug) ?? 0,
    })),
    repos: [...repos.values()].sort((a, b) => {
      const aTime = Date.parse(a.starredAt ?? '') || 0
      const bTime = Date.parse(b.starredAt ?? '') || 0
      return bTime - aTime || a.nameWithOwner.localeCompare(b.nameWithOwner)
    }),
  }

  let previous = null
  try {
    previous = JSON.parse(await readFile(OUT_FILE, 'utf8'))
  } catch {
    // Pas encore de fichier : première synchronisation.
  }

  const unchanged =
    previous &&
    !previous.demo &&
    previous.viewer?.login === catalog.viewer?.login &&
    JSON.stringify(previous.lists) === JSON.stringify(catalog.lists) &&
    JSON.stringify(previous.repos) === JSON.stringify(catalog.repos)

  if (unchanged) {
    console.log(`\n✔ Aucun changement (${catalog.totalStars} dépôts déjà à jour).\n`)
    return
  }

  await mkdir(dirname(OUT_FILE), { recursive: true })
  const temporary = `${OUT_FILE}.tmp`
  await writeFile(temporary, JSON.stringify(catalog), 'utf8')
  await rename(temporary, OUT_FILE)

  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1)
  console.log(
    `\n✔ ${catalog.totalStars} dépôt(s) et ${catalog.lists.length} liste(s) écrits dans ${OUT_FILE} (${seconds}s).\n`,
  )
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error))
})
