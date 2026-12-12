import type { QueryClient } from '@tanstack/react-query'

/**
 * Refetch search results after a change. The server updates its search index just
 * after answering, so refetch again a moment later to pick that up.
 */
export function invalidateSearchSoon(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ['search'] })
  setTimeout(() => qc.invalidateQueries({ queryKey: ['search'] }), 1500)
}
