import type { Catalog } from '../types'

export async function loadCatalog(): Promise<Catalog> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/stars.json`, {
    cache: 'no-cache',
  })

  if (!response.ok) {
    throw new Error(`Impossible de charger les données (${response.status})`)
  }

  const data = (await response.json()) as Catalog

  if (!Array.isArray(data.repos) || !Array.isArray(data.lists)) {
    throw new Error('Le fichier de données est invalide.')
  }

  return data
}
