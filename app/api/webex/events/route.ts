import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { getSql } from '@/lib/db'
// import { verifyWebexSecret } from '@/lib/auth'

function pick(...values: unknown[]): string | null {
  for (const v of values) {
    if (v !== undefined && v !== null && v !== '') {
      return typeof v === 'string' ? v : JSON.stringify(v)
    }
  }
  return null
}

export async function POST(req: NextRequest) {
  // Bật lại xác thực khi triển khai production:
  // if (!verifyWebexSecret(req)) {
  //   return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  // }

  const { searchParams } = new URL(req.url)
  const rawText = await req.text()

  // Nhánh riêng cho dữ liệu "raw-text" (Headers/Media stream): Webex không gửi được
  // custom HTTP header (đã xác nhận qua log — allHeaderKeys không có header tùy chỉnh
  // nào), và nhúng biến object vào JSON body làm vỡ cú pháp do dấu nháy kép chưa escape
  // (vd provider="CcpWxSinchUS"). Giải pháp: gửi interaction_id qua query string (an
  // toàn, không ký tự đặc biệt), còn body là TOÀN BỘ raw text, không bọc JSON —
  // không cần parse, không thể vỡ cú pháp.
  const captureField = searchParams.get('capture_field')

  if (captureField === 'headers' || captureField === 'media_stream') {
    const id = randomUUID()
    const sql = getSql()
    const interactionId = searchParams.get('interaction_id')
    const eventType = searchParams.get('event_type') ?? captureField.toUpperCase()
    const value = rawText.trim() || null
    const rawPayload = JSON.stringify({ raw_text: rawText })

    try {
      if (captureField === 'headers') {
        await sql`
          INSERT INTO call_captures (
            id, interaction_id, event_type, headers_raw, raw_payload
          ) VALUES (
            ${id}, ${interactionId}, ${eventType}, ${value}, ${rawPayload}::jsonb
          )
        `
      } else {
        await sql`
          INSERT INTO call_captures (
            id, interaction_id, event_type, media_stream_raw, raw_payload
          ) VALUES (
            ${id}, ${interactionId}, ${eventType}, ${value}, ${rawPayload}::jsonb
          )
        `
      }

      return NextResponse.json({ ok: true, id, interaction_id: interactionId })
    } catch (error) {
      console.error('[WEBEX_EVENTS_ERROR]', error)

      return NextResponse.json(
        { ok: false, error: 'failed_to_store_webex_event' },
        { status: 500 }
      )
    }
  }

  // Nhánh thường: body là JSON đầy đủ (CALL_STARTED, CALL_COMPLETED, AGENT_ANSWERED...).
  let body: Record<string, any>

  try {
    body = JSON.parse(rawText)
  } catch (err) {
    // Log nguyên văn body lỗi để xem trong Vercel Logs khi JSON không parse được
    // (dấu ngoặc kép cong, thiếu giá trị, ký tự lạ do copy-paste...).
    console.error('[WEBEX_EVENTS_INVALID_JSON]', {
      error: err instanceof Error ? err.message : String(err),
      rawBody: rawText,
    })

    return NextResponse.json(
      { error: 'invalid json body', raw_body_preview: rawText.slice(0, 2000) },
      { status: 400 }
    )
  }

  const interactionId = pick(
    body.interaction_id,
    body.InteractionId,
    body.interactionId
  )

  const eventType =
    pick(body.event_type, body.EventType, body.eventType) ?? 'UNKNOWN'

  const id = randomUUID()
  const sql = getSql()

  try {
    await sql`
      INSERT INTO call_captures (
        id, interaction_id, event_type, raw_payload
      ) VALUES (
        ${id}, ${interactionId}, ${eventType}, ${JSON.stringify(body)}::jsonb
      )
    `

    return NextResponse.json({
      ok: true,
      id,
      interaction_id: interactionId,
    })
  } catch (error) {
    console.error('[WEBEX_EVENTS_ERROR]', error)

    return NextResponse.json(
      { ok: false, error: 'failed_to_store_webex_event' },
      { status: 500 }
    )
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    message: 'Webex events endpoint. Gửi POST với JSON body.',
  })
}
