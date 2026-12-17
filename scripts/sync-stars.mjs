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

import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const API_URL = 'https://api.github.com/graphql'
const TOKEN = process.env.STARS_TOKEN || process.env.GITHUB_TOKEN
const OUT_FILE = process.env.STARS_OUT || join(process.cwd(), 'public/data/stars.json')
const PAGE_SIZE = 100
const MAX_ATTEMPTS = 3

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

const FINGERPRINT_QUERY = /* GraphQL */ `
  query Fingerprint($cursor: String) {
    viewer {
      login
      avatarUrl
      starredRepositories(
        first: 1
        orderBy: { field: STARRED_AT, direction: DESC }
      ) {
        totalCount
        edges {
          starredAt
          node {
            nameWithOwner
          }
        }
      }
      lists(first: ${PAGE_SIZE}, after: $cursor) {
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
          lastAddedAt
          updatedAt
        }
      }
    }
  }
`

const LIST_ITEM_NAMES_QUERY = /* GraphQL */ `
  query ListItemNames($id: ID!, $cursor: String) {
    node(id: $id) {
      ... on UserList {
        items(first: ${PAGE_SIZE}, after: $cursor) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            ... on Repository {
              nameWithOwner
            }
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

const REPOSITORY_QUERY = /* GraphQL */ `
  ${REPO_FRAGMENT}
  query Repository($owner: String!, $name: String!) {
    repository(owner: $owner, name: $name) {
      ...RepoFields
    }
  }
`

class RetryableError extends Error {}

const LIST_EMOJI = {
  art: '🎨',
  black_large_square: '⬛',
  computer: '💻',
  earth_africa: '🌍',
  gem: '💎',
  globe_with_meridians: '🌐',
  hammer_and_wrench: '🛠️',
  iphone: '📱',
  lock: '🔒',
  octocat: '🐙',
  robot: '🤖',
  rocket: '🚀',
  sparkles: '✨',
  star: '⭐',
  tools: '🧰',
  zap: '⚡',
}

/**
 * GitHub renvoie parfois les noms de listes avec des shortcodes (`:gem:`)
 * au lieu des emojis. On les rend lisibles pour l'interface.
 */
function formatListName(name) {
  const trimmed = name.trim()
  const match = trimmed.match(/^:([a-z0-9_+-]+):\s*/i)
  if (!match) return trimmed

  const emoji = LIST_EMOJI[match[1].toLowerCase()]
  const rest = trimmed.slice(match[0].length)
  return emoji ? `${emoji} ${rest}` : rest
}

function fail(message) {
  console.error(`\n✖ ${message}\n`)
  process.exit(1)
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function graphql(query, variables = {}) {
  let lastError = null

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          Authorization: `bearer ${TOKEN}`,
          'Content-Type': 'application/json',
          'User-Agent': 'starred-catalog',
        },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(60_000),
      })

      const raw = await response.text()
      let payload
      try {
        payload = JSON.parse(raw)
      } catch {
        const preview = raw
          .replace(/<[^>]*>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 160)
        throw new RetryableError(
          `Réponse GitHub illisible (HTTP ${response.status})${preview ? ` : ${preview}` : ''}`,
        )
      }

      if (payload.errors?.length) {
        const details = payload.errors.map((error) => error.message).join(' · ')
        const hint = /scope|not accessible|forbidden/i.test(details)
          ? ' Vérifie que STARS_TOKEN est un PAT classic avec le scope read:user.'
          : ''
        throw new Error(`GraphQL : ${details}${hint}`)
      }

      if (!response.ok) {
        throw new RetryableError(`GitHub a répondu HTTP ${response.status}`)
      }

      return payload.data
    } catch (error) {
      lastError = error
      const retryable =
        error instanceof RetryableError ||
        (error instanceof Error &&
          ['TimeoutError', 'AbortError', 'TypeError'].includes(error.name))

      if (!retryable || attempt === MAX_ATTEMPTS) break
      console.warn(`  … erreur temporaire (${error.message}), nouvelle tentative…`)
      await sleep(1000 * attempt)
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError))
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

/**
 * Requête légère pour savoir si quelque chose a changé côté utilisateur :
 * nombre d'étoiles, dernière étoile ajoutée, métadonnées des listes.
 */
async function fetchFingerprint() {
  const lists = []
  let viewer = null
  let starCount = 0
  let latestStar = null
  let cursor = null

  do {
    const data = await graphql(FINGERPRINT_QUERY, { cursor })
    viewer = data.viewer

    const stars = data.viewer.starredRepositories
    starCount = stars.totalCount
    const firstEdge = stars.edges[0]
    latestStar = firstEdge
      ? { starredAt: firstEdge.starredAt, nameWithOwner: firstEdge.node.nameWithOwner }
      : null

    lists.push(...data.viewer.lists.nodes)
    cursor = data.viewer.lists.pageInfo.hasNextPage
      ? data.viewer.lists.pageInfo.endCursor
      : null
  } while (cursor)

  const state = {
    login: viewer.login,
    starCount,
    latestStar,
    lists: lists
      .filter((list) => !list.isPrivate)
      .map((list) => ({
        id: list.id,
        name: list.name,
        slug: list.slug,
        description: list.description,
        lastAddedAt: list.lastAddedAt,
        updatedAt: list.updatedAt,
      }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  }

  const fingerprint = createHash('sha256')
    .update(JSON.stringify(state))
    .digest('hex')
    .slice(0, 16)

  return { fingerprint, lists, viewer }
}

async function fetchListItemNames(list) {
  const names = []
  let cursor = null

  do {
    const data = await graphql(LIST_ITEM_NAMES_QUERY, { id: list.id, cursor })
    const connection = data.node?.items
    if (!connection) break
    names.push(...connection.nodes.map((node) => node.nameWithOwner))
    cursor = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null
  } while (cursor)

  return names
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

async function fetchRepository(nameWithOwner) {
  const separator = nameWithOwner.indexOf('/')
  if (separator === -1) return null

  const owner = nameWithOwner.slice(0, separator)
  const name = nameWithOwner.slice(separator + 1)
  const data = await graphql(REPOSITORY_QUERY, { owner, name })
  return data.repository
}

async function main() {
  if (!TOKEN) {
    fail(
      'Token manquant. Définis STARS_TOKEN (PAT classic avec le scope read:user) avant de lancer la synchronisation.',
    )
  }

  const startedAt = Date.now()
  const forceFull = (process.env.STARS_FORCE_FULL ?? 'true') !== 'false'

  let previous = null
  try {
    previous = JSON.parse(await readFile(OUT_FILE, 'utf8'))
  } catch {
    // Pas encore de fichier : première synchronisation.
  }

  console.log('→ Vérification des nouveautés GitHub…')
  const { fingerprint, lists, viewer } = await fetchFingerprint()

  if (!forceFull && previous && !previous.demo && previous.fingerprint === fingerprint) {
    console.log('\n✔ Rien de nouveau (aucune étoile ni liste modifiée).\n')
    return
  }

  if (!forceFull && previous && !previous.demo) {
    console.log('→ Nouveauté détectée, synchronisation complète…')
  } else {
    console.log('→ Synchronisation complète…')
  }

  const publicLists = lists.filter((list) => !list.isPrivate)

  const membership = new Map()
  const itemsByList = new Map()
  let membershipCount = 0

  for (const list of publicLists) {
    const names = await fetchListItemNames(list)
    itemsByList.set(list.slug, names)
    membershipCount += names.length

    for (const name of names) {
      const existing = membership.get(name) ?? []
      if (!existing.includes(list.slug)) existing.push(list.slug)
      membership.set(name, existing)
    }
  }

  console.log(
    `→ ${publicLists.length} liste(s) publique(s), ${membershipCount} entrée(s). Lecture des étoiles…`,
  )

  const stars = await fetchAllStars()
  const repos = new Map()

  for (const edge of stars) {
    if (edge.node.isPrivate) continue
    repos.set(edge.node.nameWithOwner, toRepo(edge.node, edge.starredAt))
  }

  const missing = new Set()
  for (const names of itemsByList.values()) {
    for (const name of names) {
      if (!repos.has(name)) missing.add(name)
    }
  }

  if (missing.size > 0) {
    console.log(`→ ${missing.size} dépôt(s) de liste à récupérer séparément…`)
    for (const name of missing) {
      const node = await fetchRepository(name)
      if (node && !node.isPrivate) {
        repos.set(node.nameWithOwner, toRepo(node, null))
      }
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
    fingerprint,
    viewer: viewer ? { login: viewer.login, avatarUrl: viewer.avatarUrl } : null,
    totalStars: repos.size,
    lists: publicLists.map((list) => ({
      id: list.id,
      name: formatListName(list.name),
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
