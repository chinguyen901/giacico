import { NextRequest, NextResponse } from 'next/server'
import { getSql } from '@/lib/db'

/**
 * Debug endpoint: trả về đúng JSON gốc Webex gửi lên (chưa qua xử lý),
 * lấy thẳng từ call_captures.raw_payload.
 */
export async function GET(req: NextRequest) {
  const sql = getSql()
  const { searchParams } = new URL(req.url)

  const interactionId = searchParams.get('interaction_id')
  const limit = Math.min(Number(searchParams.get('limit') ?? 20) || 20, 100)

  const rows = interactionId
    ? await sql(
        `SELECT id, interaction_id, event_type, headers_raw, media_stream_raw,
                received_at, raw_payload
         FROM call_captures
         WHERE interaction_id = $1
         ORDER BY received_at DESC
         LIMIT $2`,
        [interactionId, limit]
      )
    : await sql(
        `SELECT id, interaction_id, event_type, headers_raw, media_stream_raw,
                received_at, raw_payload
         FROM call_captures
         ORDER BY received_at DESC
         LIMIT $1`,
        [limit]
      )

  return NextResponse.json({ rows })
}
