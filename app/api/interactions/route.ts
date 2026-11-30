import { NextRequest, NextResponse } from 'next/server'
import { getSql } from '@/lib/db'
import { buildCaptureFilters } from '@/lib/filters'

export async function GET(req: NextRequest) {
  const sql = getSql()
  const { searchParams } = new URL(req.url)

  const limit = Math.min(Number(searchParams.get('limit') ?? 50) || 50, 200)
  const offset = Math.max(Number(searchParams.get('offset') ?? 0) || 0, 0)

  const { where, params } = buildCaptureFilters(searchParams)

  const listParams = [...params, limit, offset]
  const limitIdx = params.length + 1
  const offsetIdx = params.length + 2

  const rows = await sql(
    `SELECT id, interaction_id, event_type, headers_raw, media_stream_raw,
            raw_payload, received_at
     FROM call_captures
     ${where}
     ORDER BY received_at DESC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    listParams
  )

  const countRows = await sql(
    `SELECT COUNT(*)::int AS total FROM call_captures ${where}`,
    params
  )

  return NextResponse.json({ rows, total: countRows[0]?.total ?? 0 })
}
