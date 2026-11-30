export function buildCaptureFilters(searchParams: URLSearchParams) {
  const dateFrom = searchParams.get('date_from')
  const dateTo = searchParams.get('date_to')
  const search = searchParams.get('search')

  const conditions: string[] = []
  const params: unknown[] = []

  if (dateFrom) {
    params.push(dateFrom)
    conditions.push(`received_at >= $${params.length}`)
  }
  if (dateTo) {
    params.push(dateTo)
    conditions.push(`received_at <= $${params.length}`)
  }
  if (search) {
    params.push(`%${search}%`)
    conditions.push(`interaction_id ILIKE $${params.length}`)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  return { where, params }
}
