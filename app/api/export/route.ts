import { NextRequest, NextResponse } from 'next/server'
import { getSql } from '@/lib/db'
import { buildCaptureFilters } from '@/lib/filters'
import { toCsv } from '@/lib/csv'

const MAX_EXPORT_ROWS = 5000

export async function GET(req: NextRequest) {
  const sql = getSql()
  const { searchParams } = new URL(req.url)
  const { where, params } = buildCaptureFilters(searchParams)

  const rows = await sql(
    `SELECT id, interaction_id, event_type, headers_raw, media_stream_raw,
            raw_payload, received_at
     FROM call_captures
     ${where}
     ORDER BY received_at DESC
     LIMIT ${MAX_EXPORT_ROWS}`,
    params
  )

  const csv = toCsv(rows as Record<string, unknown>[])
  const filename = `call_captures_${new Date().toISOString().slice(0, 10)}.csv`

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
